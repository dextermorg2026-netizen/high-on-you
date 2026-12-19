import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Order, PaymentMethod, Product } from "@art-store/shared";

// Set before the app is loaded, so tests never use real credentials or local data.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "art-store-orders-"));
Object.assign(process.env, {
  DEV_DATA_DIR: dataDir,
  NODE_ENV: "test",
  FIREBASE_PROJECT_ID: "",
  FIREBASE_CLIENT_EMAIL: "",
  FIREBASE_PRIVATE_KEY: "",
  RAZORPAY_KEY_ID: "rzp_test_fake",
  RAZORPAY_KEY_SECRET: "test-key-secret",
  RAZORPAY_WEBHOOK_SECRET: "test-webhook-secret",
  RESEND_API_KEY: "",
});

const alice = { uid: "alice", name: "Alice", email: "alice@example.com" };
const bob = { uid: "bob", name: "Bob", email: "bob@example.com" };
const customer = { uid: "mock-customer-uid", name: "Art Buyer", email: "customer@example.com" };
const address = {
  name: "Test Buyer",
  phone: "9876543210",
  line1: "12 Test Street",
  city: "Hyderabad",
  state: "Telangana",
  pincode: "500034",
  isDefault: true,
};

let server: Server;
let baseUrl: string;
let orders: typeof import("../src/services/orderService");
let products: typeof import("../src/services/productService");
let settings: typeof import("../src/services/settingsService");
let gateway: typeof import("../src/lib/razorpay").paymentGateway;
let db: import("../src/lib/db").DataStore;
const addressIds: Record<string, string> = {};
let razorpayCount = 0;

before(async () => {
  const { default: app } = await import("../src/index");
  orders = await import("../src/services/orderService");
  products = await import("../src/services/productService");
  settings = await import("../src/services/settingsService");
  gateway = (await import("../src/lib/razorpay")).paymentGateway;
  db = (await import("../src/lib/db")).getDb();
  const { addAddress } = await import("../src/services/userService");
  for (const user of [alice, bob, customer]) {
    addressIds[user.uid] = (await addAddress(user, address)).addresses[0].id;
  }
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  process.env.NODE_ENV = "development"; // enables the mock tokens; the app has already started
});

beforeEach(async () => {
  gateway.createOrder = async () => `order_${++razorpayCount}`;
  gateway.findCapturedPayment = async () => null;
  await settings.updateSettings({ storeOpen: true, codEnabled: false, codFee: 0 });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

function artwork(price = 100000, stock = 1): Promise<Product> {
  return products.createProduct({
    title: "Painting",
    description: "A test artwork description.",
    categoryId: "c",
    tags: [],
    type: "ready",
    price,
    stock,
    status: "published",
    images: [],
    dimensions: { width: 10, height: 10, unit: "cm" },
    medium: "Acrylic",
    framed: false,
  });
}

function buy(user: typeof alice, productId: string, qty = 1, paymentMethod: PaymentMethod = "razorpay") {
  return orders.createOrder(user, { items: [{ productId, qty }], addressId: addressIds[user.uid], paymentMethod });
}

async function stockOf(id: string): Promise<[number, string]> {
  const p = await products.getProductById(id);
  assert.ok(p);
  return [p.stock, p.status];
}

async function orderById(id: string): Promise<Order> {
  const doc = await db.get<Order>("orders", id);
  assert.ok(doc);
  return doc.data;
}

async function expire(order: Order): Promise<void> {
  await db.update<Order>("orders", order.id, { reservedUntil: "2020-01-01T00:00:00.000Z" });
}

const paymentFor = (order: Order) => ({ id: `pay_${order.id}`, amount: order.total, currency: "INR" });
const hasCode = (code: string) => (err: unknown) => (err as { code?: string }).code === code;

function post(url: string, body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(`${baseUrl}${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function webhook(order: Order, eventId: string, secret = "test-webhook-secret"): Promise<Response> {
  const body = {
    event: "payment.captured",
    payload: { payment: { entity: { ...paymentFor(order), order_id: order.payment.razorpayOrderId } } },
  };
  const signature = crypto.createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex");
  return post("/webhooks/razorpay", body, { "x-razorpay-signature": signature, "x-razorpay-event-id": eventId });
}

test("quote charges shipping below the threshold and none at it", async () => {
  const below = await artwork(199800);
  const at = await artwork(199900);
  const q1 = await orders.quoteCart([{ productId: below.id, qty: 1 }], "razorpay");
  assert.deepEqual([q1.subtotal, q1.shippingFee, q1.total], [199800, 9900, 209700]);
  const q2 = await orders.quoteCart([{ productId: at.id, qty: 1 }], "razorpay");
  assert.deepEqual([q2.subtotal, q2.shippingFee, q2.total], [199900, 0, 199900]);
});

test("prices sent by the browser are ignored", async () => {
  const p = await artwork(500000);
  const res = await post(
    "/checkout/quote",
    { items: [{ productId: p.id, qty: 1, price: 1 }], total: 1 },
    { Authorization: "Bearer mock-customer-token" }
  );
  assert.equal(res.status, 200);
  const { data } = (await res.json()) as { data: { total: number } };
  assert.equal(data.total, 500000);
});

test("repeated cart lines cannot exceed stock", async () => {
  const p = await artwork();
  const line = { productId: p.id, qty: 1 };
  await assert.rejects(orders.quoteCart([line, line], "razorpay"), hasCode("ITEMS_UNAVAILABLE"));
});

test("two customers cannot buy the same original", async () => {
  const p = await artwork();
  const results = await Promise.allSettled([buy(alice, p.id), buy(bob, p.id)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
  assert.ok(hasCode("ITEMS_UNAVAILABLE")(failed?.reason));
  assert.deepEqual(await stockOf(p.id), [0, "sold"]);
});

test("if one item is unavailable, nothing in the cart is reserved", async () => {
  const available = await artwork();
  const gone = await artwork(100000, 0);
  await assert.rejects(
    orders.createOrder(alice, {
      items: [available, gone].map((p) => ({ productId: p.id, qty: 1 })),
      addressId: addressIds.alice,
      paymentMethod: "razorpay",
    }),
    hasCode("ITEMS_UNAVAILABLE")
  );
  assert.deepEqual(await stockOf(available.id), [1, "published"]);
});

test("stock is returned when Razorpay cannot start the payment", async () => {
  const p = await artwork();
  gateway.createOrder = async () => {
    throw new Error("offline");
  };
  await assert.rejects(buy(alice, p.id), hasCode("PAYMENT_START_FAILED"));
  assert.deepEqual(await stockOf(p.id), [1, "published"]);
});

test("expired unpaid orders return their stock", async () => {
  const p = await artwork();
  const order = await buy(alice, p.id);
  await orders.releaseExpiredOrders();
  assert.equal((await orderById(order.id)).status, "pending_payment");
  await expire(order);
  await orders.releaseExpiredOrders();
  assert.equal((await orderById(order.id)).status, "cancelled");
  assert.deepEqual(await stockOf(p.id), [1, "published"]);
});

test("an expired order that was paid is confirmed, not released", async () => {
  const p = await artwork();
  const order = await buy(alice, p.id);
  await expire(order);
  gateway.findCapturedPayment = async () => paymentFor(order);
  await orders.releaseExpiredOrders();
  assert.equal((await orderById(order.id)).status, "confirmed");
  assert.deepEqual(await stockOf(p.id), [0, "sold"]);
});

test("stock stays reserved when Razorpay cannot be reached at expiry", async () => {
  const p = await artwork();
  const order = await buy(alice, p.id);
  await expire(order);
  gateway.findCapturedPayment = async () => {
    throw new Error("offline");
  };
  await orders.releaseExpiredOrders();
  assert.equal((await orderById(order.id)).status, "pending_payment");
  assert.deepEqual(await stockOf(p.id), [0, "sold"]);
  gateway.findCapturedPayment = async () => null;
  await orders.releaseExpiredOrders();
});

test("webhook confirms an order once, even when delivered twice", async () => {
  const p = await artwork();
  const order = await buy(alice, p.id);
  assert.equal((await webhook(order, "evt_1")).status, 200);
  assert.equal((await webhook(order, "evt_1")).status, 200);
  assert.equal((await webhook(order, "evt_2")).status, 200);
  const saved = await orderById(order.id);
  assert.equal(saved.payment.status, "paid");
  assert.deepEqual(saved.statusHistory.map((h) => h.status), ["pending_payment", "confirmed"]);
  assert.deepEqual(await stockOf(p.id), [0, "sold"]);
});

test("webhook with a wrong signature is rejected", async () => {
  const order = await buy(alice, (await artwork()).id);
  assert.equal((await webhook(order, "evt_bad", "wrong-secret")).status, 400);
  assert.equal((await orderById(order.id)).status, "pending_payment");
});

test("a payment for the wrong amount does not confirm the order", async () => {
  const order = await buy(alice, (await artwork()).id);
  await orders.confirmPayment(order.id, { ...paymentFor(order), amount: 100 });
  assert.equal((await orderById(order.id)).status, "pending_payment");
});

test("a late payment is honoured if the artwork is free, otherwise flagged for refund", async () => {
  const p = await artwork();
  const first = await buy(alice, p.id);
  await orders.cancelOwnOrder(alice, first.id);
  assert.equal((await orders.confirmPayment(first.id, paymentFor(first))).status, "confirmed");
  assert.deepEqual(await stockOf(p.id), [0, "sold"]);

  const p2 = await artwork();
  const second = await buy(alice, p2.id);
  await orders.cancelOwnOrder(alice, second.id);
  await buy(bob, p2.id);
  const late = await orders.confirmPayment(second.id, paymentFor(second));
  assert.equal(late.status, "cancelled");
  assert.equal(late.payment.status, "paid");
  assert.match(late.statusHistory.at(-1)?.note ?? "", /Refund needed/);
  assert.deepEqual(await stockOf(p2.id), [0, "sold"]);
});

test("payment verification needs a valid signature", async () => {
  const p = await artwork();
  const order = await buy(customer, p.id);
  const razorpayOrderId = order.payment.razorpayOrderId as string;
  const auth = { Authorization: "Bearer mock-customer-token" };
  const body = { orderId: order.id, razorpayOrderId, razorpayPaymentId: "pay_x" };
  gateway.findCapturedPayment = async () => paymentFor(order);

  assert.equal((await post("/payments/verify", { ...body, razorpaySignature: "short" }, auth)).status, 400);
  assert.equal((await orderById(order.id)).status, "pending_payment");

  const razorpaySignature = crypto
    .createHmac("sha256", "test-key-secret")
    .update(`${razorpayOrderId}|pay_x`)
    .digest("hex");
  assert.equal((await post("/payments/verify", { ...body, razorpaySignature }, auth)).status, 200);
  assert.equal((await orderById(order.id)).status, "confirmed");
});

test("customers cannot see or cancel someone else's order", async () => {
  const order = await buy(alice, (await artwork()).id);
  await assert.rejects(orders.getOwnOrder(bob, order.id), hasCode("ORDER_NOT_FOUND"));
  await assert.rejects(orders.cancelOwnOrder(bob, order.id), hasCode("ORDER_NOT_FOUND"));
  assert.ok((await orders.listOwnOrders(bob)).every((o) => o.userId === "bob"));
});

test("cash on delivery follows the store setting and adds its fee", async () => {
  const p = await artwork(199900);
  await assert.rejects(buy(alice, p.id, 1, "cod"), hasCode("COD_UNAVAILABLE"));
  await settings.updateSettings({ codEnabled: true, codFee: 5000 });
  const order = await buy(alice, p.id, 1, "cod");
  assert.equal(order.status, "confirmed");
  assert.equal(order.total, 204900);
});

test("a paused store takes no orders", async () => {
  const p = await artwork();
  await settings.updateSettings({ storeOpen: false });
  await assert.rejects(buy(alice, p.id), hasCode("STORE_PAUSED"));
});

test("admin moves an order through to delivery, in order only", async () => {
  const { changeOrderStatus } = await import("../src/services/adminOrderService");
  await settings.updateSettings({ codEnabled: true });
  const order = await buy(alice, (await artwork()).id, 1, "cod");
  await assert.rejects(changeOrderStatus(order.id, "delivered"), hasCode("INVALID_STATUS_CHANGE"));
  await changeOrderStatus(order.id, "packed");
  const tracking = { courier: "India Post", trackingId: "AB123" };
  assert.deepEqual((await changeOrderStatus(order.id, "shipped", { tracking })).tracking, tracking);
  await assert.rejects(changeOrderStatus(order.id, "cancelled"), hasCode("INVALID_STATUS_CHANGE"));
  assert.equal((await changeOrderStatus(order.id, "delivered")).payment.status, "paid");
});

test("cancelling a paid order returns stock once and lists it for refund", async () => {
  const { changeOrderStatus, listAllOrders } = await import("../src/services/adminOrderService");
  const p = await artwork();
  const order = await buy(alice, p.id);
  await assert.rejects(changeOrderStatus(order.id, "packed"), hasCode("INVALID_STATUS_CHANGE"));
  await orders.confirmPayment(order.id, paymentFor(order));
  await changeOrderStatus(order.id, "cancelled");
  await assert.rejects(changeOrderStatus(order.id, "cancelled"), hasCode("INVALID_STATUS_CHANGE"));
  assert.deepEqual(await stockOf(p.id), [1, "published"]);

  const needsRefund = async () => (await listAllOrders({ needsRefund: true })).items.map((o) => o.id);
  assert.ok((await needsRefund()).includes(order.id));
  assert.equal((await changeOrderStatus(order.id, "refunded")).payment.status, "refunded");
  assert.ok(!(await needsRefund()).includes(order.id));
});

test("customers cannot use the admin order endpoints", async () => {
  const headers = { Authorization: "Bearer mock-customer-token" };
  assert.equal((await fetch(`${baseUrl}/admin/orders`, { headers })).status, 403);
  const asAdmin = { Authorization: "Bearer mock-admin-token" };
  assert.equal((await fetch(`${baseUrl}/admin/orders?needsRefund=true`, { headers: asAdmin })).status, 200);
});

test("confirmation email escapes customer text", async () => {
  const { orderConfirmationHtml } = await import("../src/services/orderEmails");
  const order = await buy(alice, (await artwork()).id);
  const html = orderConfirmationHtml({
    ...order,
    shippingAddress: { ...order.shippingAddress, name: "<script>x</script>" },
  });
  assert.ok(!html.includes("<script>"));
});

test("orders outside Hyderabad are refused, even to an address saved earlier", async () => {
  const { addAddress } = await import("../src/services/userService");
  const carol = { uid: "carol", name: "Carol", email: "carol@example.com" };
  const saved = await addAddress(carol, { ...address, city: "Bengaluru", state: "Karnataka", pincode: "560001" });
  const p = await artwork();
  await assert.rejects(
    orders.createOrder(carol, {
      items: [{ productId: p.id, qty: 1 }],
      addressId: saved.addresses[0].id,
      paymentMethod: "razorpay",
    }),
    hasCode("OUTSIDE_DELIVERY_AREA")
  );
  assert.deepEqual(await stockOf(p.id), [1, "published"]);

  const res = await fetch(`${baseUrl}/me/addresses`, {
    method: "POST",
    headers: { Authorization: "Bearer mock-customer-token", "Content-Type": "application/json" },
    body: JSON.stringify({ ...address, pincode: "560001" }),
  });
  assert.equal(res.status, 400);
});
