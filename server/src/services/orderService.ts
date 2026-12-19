import crypto from "crypto";
import {
  Address,
  CheckoutQuote,
  CustomRequest,
  DELIVERY_AREA_MESSAGE,
  deliversTo,
  Order,
  PaymentMethod,
  Product,
} from "@art-store/shared";
import { Doc, getDb, Transaction } from "../lib/db";
import { httpError } from "../lib/httpError";
import { CapturedPayment, paymentGateway } from "../lib/razorpay";
import { AuthenticatedUser } from "../middleware/auth";
import { CartLine, mergeLines, priceCart } from "./pricing";
import { getSettings } from "./settingsService";
import { getProfile } from "./userService";
import { sendOrderConfirmation } from "./orderEmails";

export const ORDERS = "orders";
export const COMMISSIONS = "customRequests";
const PRODUCTS = "products";
const COUNTERS = "counters";

/** How long unpaid orders hold their artworks. */
export const RESERVATION_MINUTES = 30;

export function reservationEnd(from: Date): string {
  return new Date(from.getTime() + RESERVATION_MINUTES * 60_000).toISOString();
}

/** Next number in a yearly series, such as VB-2026-0001. Call before any write in the transaction. */
export async function nextNumber(tx: Transaction, series: string, prefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const counterId = `${series}-${year}`;
  const counter = await tx.get<{ value: number }>(COUNTERS, counterId);
  const value = (counter?.data.value ?? 0) + 1;
  tx.set(COUNTERS, counterId, { value });
  return `${prefix}-${year}-${String(value).padStart(4, "0")}`;
}

async function loadProducts(
  get: (id: string) => Promise<Doc<Product> | null>,
  lines: CartLine[]
): Promise<Map<string, Product>> {
  const docs = await Promise.all(lines.map((l) => get(l.productId)));
  const products = new Map<string, Product>();
  for (const doc of docs) if (doc) products.set(doc.id, doc.data);
  return products;
}

export async function quoteCart(lines: CartLine[], paymentMethod: PaymentMethod): Promise<CheckoutQuote> {
  const merged = mergeLines(lines);
  const settings = await getSettings();
  const products = await loadProducts((id) => getDb().get<Product>(PRODUCTS, id), merged);
  return priceCart(merged, products, settings, paymentMethod);
}

/** Removes stock for an order. Taking the last one marks the artwork sold (DEC-007). */
function takeStock(tx: Transaction, order: Order, products: Map<string, Product>, now: string): void {
  for (const { productId, qty } of order.items) {
    const product = products.get(productId);
    if (!product) continue;
    const stock = product.stock - qty;
    tx.set<Product>(PRODUCTS, productId, {
      ...product,
      stock,
      status: stock <= 0 ? "sold" : product.status,
      updatedAt: now,
    });
  }
}

export function loadOrderProducts(tx: Transaction, order: Order): Promise<Map<string, Product>> {
  return loadProducts((id) => tx.get<Product>(PRODUCTS, id), order.items);
}

/** Puts stock back. Artworks the admin has hidden or deleted meanwhile stay that way. */
export function returnStock(tx: Transaction, order: Order, products: Map<string, Product>, now: string): void {
  for (const { productId, qty } of order.items) {
    const product = products.get(productId);
    if (!product) continue;
    tx.set<Product>(PRODUCTS, productId, {
      ...product,
      stock: product.stock + qty,
      status: product.status === "sold" && product.stock <= 0 ? "published" : product.status,
      updatedAt: now,
    });
  }
}

export function withStatus(order: Order, status: Order["status"], at: string, note?: string): Order {
  return {
    ...order,
    status,
    statusHistory: [...order.statusHistory, { status, at, ...(note ? { note } : {}) }],
    updatedAt: at,
  };
}

/** Addresses saved before the delivery area changed are still checked here. */
export function assertDeliverable(address: Address | undefined): asserts address is Address {
  if (!address) throw httpError(400, "ADDRESS_NOT_FOUND", "Please choose a delivery address.");
  if (!deliversTo(address.pincode)) throw httpError(400, "OUTSIDE_DELIVERY_AREA", DELIVERY_AREA_MESSAGE);
}

export async function createOrder(
  user: AuthenticatedUser,
  input: { items: CartLine[]; addressId: string; paymentMethod: PaymentMethod }
): Promise<Order> {
  const lines = mergeLines(input.items);
  const settings = await getSettings();
  const profile = await getProfile(user);
  const address = profile.addresses.find((a) => a.id === input.addressId);
  assertDeliverable(address);

  await releaseExpiredOrders();

  const id = crypto.randomUUID();
  const now = new Date();
  const at = now.toISOString();
  const isCod = input.paymentMethod === "cod";

  // Stock check, stock reservation and order creation succeed or fail together.
  const order = await getDb().runTransaction(async (tx) => {
    const products = await loadProducts((pid) => tx.get<Product>(PRODUCTS, pid), lines);
    const quote = priceCart(lines, products, settings, input.paymentMethod);

    const orderNumber = await nextNumber(tx, "orders", "VB");
    const status = isCod ? "confirmed" : "pending_payment";
    const created: Order = {
      id,
      orderNumber,
      userId: user.uid,
      ...quote,
      shippingAddress: address,
      payment: { method: input.paymentMethod, status: "pending" },
      status,
      statusHistory: [{ status, at }],
      source: "cart",
      ...(isCod ? {} : { reservedUntil: reservationEnd(now) }),
      createdAt: at,
      updatedAt: at,
    };
    takeStock(tx, created, products, at);
    tx.set(ORDERS, id, created);
    return created;
  });

  if (isCod) {
    await sendOrderConfirmation(order);
    return order;
  }

  return startPayment(order);
}

/** Creates the Razorpay order. Never inside a transaction: a retry would create duplicates. */
export async function startPayment(order: Order): Promise<Order> {
  const { id } = order;
  try {
    const razorpayOrderId = await paymentGateway.createOrder(order.total, order.id);
    const { data } = await getDb().update<Order>(ORDERS, id, { payment: { ...order.payment, razorpayOrderId } });
    return data;
  } catch (err) {
    console.error(`[Orders] Could not start payment for ${order.orderNumber}:`, err);
    await cancelPendingOrder(id, "Payment could not be started");
    throw httpError(502, "PAYMENT_START_FAILED", "We could not start the payment. Please try again.");
  }
}

/** Cancels an unpaid order and returns its stock. Does nothing if it is no longer pending. */
async function cancelPendingOrder(id: string, note: string): Promise<Order> {
  return getDb().runTransaction(async (tx) => {
    const doc = await tx.get<Order>(ORDERS, id);
    if (!doc) throw httpError(404, "ORDER_NOT_FOUND", "Order not found.");
    if (doc.data.status !== "pending_payment") return doc.data;
    const products = await loadOrderProducts(tx, doc.data);
    const at = new Date().toISOString();
    returnStock(tx, doc.data, products, at);
    const cancelled = withStatus(doc.data, "cancelled", at, note);
    tx.set(ORDERS, id, cancelled);
    return cancelled;
  });
}

/**
 * Records a captured payment. Safe to call repeatedly: the checkout return, the
 * webhook and the expiry check may all report the same payment.
 */
export async function confirmPayment(orderId: string, payment: CapturedPayment): Promise<Order> {
  const { order, newlyConfirmed } = await getDb().runTransaction(async (tx) => {
    const doc = await tx.get<Order>(ORDERS, orderId);
    if (!doc) throw httpError(404, "ORDER_NOT_FOUND", "Order not found.");
    const current = doc.data;
    if (current.payment.status !== "pending") return { order: current, newlyConfirmed: false };
    if (payment.amount !== current.total || payment.currency !== "INR") {
      console.error(`[Orders] Payment ${payment.id} does not match the total of ${current.orderNumber}.`);
      return { order: current, newlyConfirmed: false };
    }

    const at = new Date().toISOString();
    const paid: Order = {
      ...current,
      payment: { ...current.payment, status: "paid", razorpayPaymentId: payment.id },
    };

    if (current.source === "commission") return settleCommission(tx, paid, at);

    if (current.status === "pending_payment") {
      const confirmed = withStatus(paid, "confirmed", at);
      tx.set(ORDERS, orderId, confirmed);
      return { order: confirmed, newlyConfirmed: true };
    }

    // The money arrived after the reservation ended. Take the stock again if it is still there.
    const products = await loadOrderProducts(tx, current);
    const inStock = current.items.every((i) => {
      const p = products.get(i.productId);
      return p?.status === "published" && p.stock >= i.qty;
    });
    if (inStock) {
      takeStock(tx, current, products, at);
      const confirmed = withStatus(paid, "confirmed", at, "Payment arrived late");
      tx.set(ORDERS, orderId, confirmed);
      return { order: confirmed, newlyConfirmed: true };
    }
    console.error(`[Orders] REFUND NEEDED: ${current.orderNumber} was paid after its artwork was sold.`);
    const refundNeeded = withStatus(paid, "cancelled", at, "Paid after the artwork was sold. Refund needed.");
    tx.set(ORDERS, orderId, refundNeeded);
    return { order: refundNeeded, newlyConfirmed: false };
  });

  if (newlyConfirmed) await sendOrderConfirmation(order);
  return order;
}

/** Confirms a commission payment and moves the commission on, in the same transaction. */
async function settleCommission(
  tx: Transaction,
  paid: Order,
  at: string
): Promise<{ order: Order; newlyConfirmed: boolean }> {
  const doc = await tx.get<CustomRequest>(COMMISSIONS, paid.commissionId ?? "");
  const isAdvance = paid.commissionPart === "advance";
  if (doc?.data.status !== (isAdvance ? "accepted" : "ready")) {
    // Already paid with another order, or cancelled meanwhile.
    console.error(`[Orders] REFUND NEEDED: ${paid.orderNumber} was not due when it was paid.`);
    const note = "Paid when no payment was due. Refund needed.";
    const refundNeeded = withStatus(paid, "cancelled", at, note);
    tx.set(ORDERS, paid.id, refundNeeded);
    return { order: refundNeeded, newlyConfirmed: false };
  }
  const commission = doc.data;
  const status = isAdvance ? "advance_paid" : "paid_full";
  const confirmed = withStatus(paid, "confirmed", at);
  tx.set(ORDERS, paid.id, confirmed);
  tx.set<CustomRequest>(COMMISSIONS, doc.id, {
    ...commission,
    status,
    statusHistory: [...commission.statusHistory, { status, at }],
    paidOrderIds: [...commission.paidOrderIds, paid.id],
    amountPaid: commission.amountPaid + paid.total,
    updatedAt: at,
  });
  return { order: confirmed, newlyConfirmed: true };
}

/** Asks Razorpay whether a pending order has been paid, in case the webhook is late or missed. */
async function syncPayment(order: Order): Promise<Order> {
  const { razorpayOrderId } = order.payment;
  if (order.status !== "pending_payment" || !razorpayOrderId) return order;
  const payment = await paymentGateway.findCapturedPayment(razorpayOrderId);
  return payment ? confirmPayment(order.id, payment) : order;
}

export async function releaseExpiredOrders(): Promise<void> {
  const expired = await getDb().list<Order>(ORDERS, {
    where: [
      { field: "status", op: "==", value: "pending_payment" },
      { field: "reservedUntil", op: "<=", value: new Date().toISOString() },
    ],
    orderByField: "reservedUntil",
    limit: 20,
  });
  for (const { data } of expired) {
    try {
      const order = await syncPayment(data);
      if (order.status === "pending_payment") await cancelPendingOrder(order.id, "Payment time ran out");
    } catch (err) {
      // Keep the reservation: releasing without knowing whether it was paid could oversell.
      console.error(`[Orders] Could not check expired order ${data.orderNumber}:`, err);
    }
  }
}

async function findOwnOrder(user: AuthenticatedUser, id: string): Promise<Order> {
  const doc = await getDb().get<Order>(ORDERS, id);
  if (!doc || doc.data.userId !== user.uid) throw httpError(404, "ORDER_NOT_FOUND", "Order not found.");
  return doc.data;
}

export async function listOwnOrders(user: AuthenticatedUser): Promise<Order[]> {
  const docs = await getDb().list<Order>(ORDERS, {
    where: [{ field: "userId", op: "==", value: user.uid }],
    orderByField: "createdAt",
    orderDirection: "desc",
    limit: 50,
  });
  return docs.map((d) => d.data);
}

export async function getOwnOrder(user: AuthenticatedUser, id: string): Promise<Order> {
  const order = await findOwnOrder(user, id);
  try {
    return await syncPayment(order);
  } catch (err) {
    console.error(`[Orders] Could not check payment for ${order.orderNumber}:`, err);
    return order;
  }
}

export async function cancelOwnOrder(user: AuthenticatedUser, id: string): Promise<Order> {
  const order = await syncPayment(await findOwnOrder(user, id));
  if (order.status !== "pending_payment") {
    throw httpError(409, "ORDER_NOT_CANCELLABLE", "This order can no longer be cancelled here.");
  }
  return cancelPendingOrder(id, "Cancelled by customer");
}

export async function findOrderByRazorpayId(razorpayOrderId: string): Promise<Order | null> {
  const docs = await getDb().list<Order>(ORDERS, {
    where: [{ field: "payment.razorpayOrderId", op: "==", value: razorpayOrderId }],
    limit: 1,
  });
  return docs[0]?.data ?? null;
}
