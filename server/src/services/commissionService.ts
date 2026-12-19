import crypto from "crypto";
import {
  Address,
  commissionBalance,
  CommissionPart,
  CommissionStatus,
  CustomRequest,
  nextCommissionStatuses,
  Order,
  OrderTracking,
  PaginatedResult,
} from "@art-store/shared";
import { assertOwnUploads } from "../lib/cloudinary";
import { getDb, Transaction, WhereClause } from "../lib/db";
import { httpError } from "../lib/httpError";
import { AuthenticatedUser } from "../middleware/auth";
import { notifyArtist, notifyCustomer } from "./commissionEmails";
import { COMMISSIONS, nextNumber, ORDERS, reservationEnd, startPayment, withStatus } from "./orderService";
import { getSettings } from "./settingsService";
import { getProfile } from "./userService";

const PAGE_SIZE = 30;
const MAX_MESSAGES = 300;
const MAX_PROGRESS_IMAGES = 30;

export interface CommissionInput {
  description: string;
  referenceImages: CustomRequest["referenceImages"];
  size: string;
  medium: string;
  framed: boolean;
  deadline?: string;
}

function notFound(): Error {
  return httpError(404, "COMMISSION_NOT_FOUND", "Commission request not found.");
}

/** Expiry is worked out when reading, so no scheduled job is needed. */
function current(c: CustomRequest): CustomRequest {
  const expired = c.status === "quoted" && c.quote && Date.parse(c.quote.validUntil) < Date.now();
  return expired ? { ...c, status: "expired" } : c;
}

function moveTo(c: CustomRequest, status: CommissionStatus, note?: string): CustomRequest {
  const at = new Date().toISOString();
  return {
    ...c,
    status,
    statusHistory: [...c.statusHistory, { status, at, ...(note ? { note } : {}) }],
    updatedAt: at,
  };
}

async function edit(
  id: string,
  change: (c: CustomRequest, tx: Transaction) => CustomRequest | Promise<CustomRequest>
): Promise<CustomRequest> {
  return getDb().runTransaction(async (tx) => {
    const doc = await tx.get<CustomRequest>(COMMISSIONS, id);
    if (!doc) throw notFound();
    const next = await change(current(doc.data), tx);
    tx.set(COMMISSIONS, id, next);
    return next;
  });
}

function requireOwner(c: CustomRequest, user: AuthenticatedUser): void {
  // Reported as missing, so ids of other people's requests cannot be probed.
  if (c.userId !== user.uid) throw notFound();
}

// ---- Customer ----

export async function createCommission(user: AuthenticatedUser, input: CommissionInput): Promise<CustomRequest> {
  assertOwnUploads(input.referenceImages, "commissions");
  if (!(await getSettings()).storeOpen) {
    throw httpError(409, "STORE_PAUSED", "Vybhavi is taking a short break from new requests. Please check back soon.");
  }
  await getProfile(user); // makes sure an email address is on file for updates

  const id = crypto.randomUUID();
  const at = new Date().toISOString();
  const created = await getDb().runTransaction(async (tx) => {
    const requestNumber = await nextNumber(tx, "commissions", "CR");
    const request: CustomRequest = {
      ...input,
      id,
      requestNumber,
      userId: user.uid,
      status: "submitted",
      messages: [],
      progressImages: [],
      paidOrderIds: [],
      amountPaid: 0,
      statusHistory: [{ status: "submitted", at }],
      createdAt: at,
      updatedAt: at,
    };
    tx.set(COMMISSIONS, id, request);
    return request;
  });
  await notifyArtist(created, "New commission request");
  return created;
}

export async function listOwnCommissions(user: AuthenticatedUser): Promise<CustomRequest[]> {
  const docs = await getDb().list<CustomRequest>(COMMISSIONS, {
    where: [{ field: "userId", op: "==", value: user.uid }],
    orderByField: "createdAt",
    orderDirection: "desc",
    limit: 50,
  });
  return docs.map((d) => current(d.data));
}

export async function getOwnCommission(user: AuthenticatedUser, id: string): Promise<CustomRequest> {
  const commission = await getCommission(id);
  requireOwner(commission, user);
  return commission;
}

export async function rejectQuote(user: AuthenticatedUser, id: string): Promise<CustomRequest> {
  const rejected = await edit(id, (c) => {
    requireOwner(c, user);
    if (c.status !== "quoted") throw httpError(409, "NO_OPEN_QUOTE", "There is no open quote to decline.");
    return moveTo(c, "rejected");
  });
  await notifyArtist(rejected, "Quote declined");
  return rejected;
}

/**
 * Starts the advance or balance payment. Each payment is an ordinary order, so it
 * uses the same Razorpay, webhook and expiry code as the shop. An unpaid order that
 * is still open is reused; confirmPayment moves the commission on once it is paid.
 */
async function openPayment(
  user: AuthenticatedUser,
  id: string,
  part: CommissionPart,
  address?: Address
): Promise<Order> {
  const { order, isNew } = await getDb().runTransaction(async (tx) => {
    const doc = await tx.get<CustomRequest>(COMMISSIONS, id);
    if (!doc) throw notFound();
    const c = current(doc.data);
    requireOwner(c, user);

    const payable = part === "advance" ? c.status === "quoted" || c.status === "accepted" : c.status === "ready";
    if (!payable || !c.quote) {
      throw c.status === "expired"
        ? httpError(409, "QUOTE_EXPIRED", "This quote has expired. Send a message to ask for a new one.")
        : httpError(409, "NOT_PAYABLE", "There is nothing to pay on this commission right now.");
    }
    const shippingAddress = address ?? c.shippingAddress;
    if (!shippingAddress) throw httpError(400, "ADDRESS_NOT_FOUND", "Please choose a delivery address.");

    const previous = c.orderId ? (await tx.get<Order>(ORDERS, c.orderId))?.data : undefined;
    if (
      previous?.status === "pending_payment" &&
      previous.commissionPart === part &&
      previous.payment.razorpayOrderId &&
      previous.reservedUntil &&
      Date.parse(previous.reservedUntil) > Date.now()
    ) {
      return { order: previous, isNew: false };
    }

    const { advance, balance } = commissionBalance(c.quote);
    const amount = part === "advance" ? advance : balance;
    const orderNumber = await nextNumber(tx, "orders", "VB");
    const now = new Date();
    const at = now.toISOString();
    const created: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      userId: user.uid,
      items: [
        {
          productId: c.id,
          titleSnapshot: `Custom artwork ${c.requestNumber} (${part === "balance" ? "balance" : balance > 0 ? "advance" : "full payment"})`,
          priceSnapshot: amount,
          qty: 1,
          imageSnapshot: "",
        },
      ],
      subtotal: amount,
      shippingFee: 0, // the quoted price includes delivery
      total: amount,
      shippingAddress,
      payment: { method: "razorpay", status: "pending" },
      status: "pending_payment",
      statusHistory: [{ status: "pending_payment", at }],
      reservedUntil: reservationEnd(now),
      source: "commission",
      commissionId: c.id,
      commissionPart: part,
      createdAt: at,
      updatedAt: at,
    };
    tx.set(ORDERS, created.id, created);
    const accepted = c.status === "quoted" ? moveTo(c, "accepted") : c;
    tx.set<CustomRequest>(COMMISSIONS, id, { ...accepted, orderId: created.id, shippingAddress });
    return { order: created, isNew: true };
  });
  return isNew ? startPayment(order) : order;
}

export async function acceptQuote(user: AuthenticatedUser, id: string, addressId: string): Promise<Order> {
  const address = (await getProfile(user)).addresses.find((a) => a.id === addressId);
  if (!address) throw httpError(400, "ADDRESS_NOT_FOUND", "Please choose a delivery address.");
  return openPayment(user, id, "advance", address);
}

export function payBalance(user: AuthenticatedUser, id: string): Promise<Order> {
  return openPayment(user, id, "balance");
}

function withMessage(c: CustomRequest, from: "customer" | "admin", text: string): CustomRequest {
  if (c.messages.length >= MAX_MESSAGES) {
    throw httpError(409, "THREAD_FULL", "This conversation is full. Please contact us on WhatsApp or Instagram.");
  }
  const at = new Date().toISOString();
  return { ...c, messages: [...c.messages, { from, text, at }], updatedAt: at };
}

export async function sendCustomerMessage(user: AuthenticatedUser, id: string, text: string): Promise<CustomRequest> {
  const updated = await edit(id, (c) => {
    requireOwner(c, user);
    return withMessage(c, "customer", text);
  });
  await notifyArtist(updated, "New message");
  return updated;
}

// ---- Artist ----

export async function getCommission(id: string): Promise<CustomRequest> {
  const doc = await getDb().get<CustomRequest>(COMMISSIONS, id);
  if (!doc) throw notFound();
  return current(doc.data);
}

export async function listAllCommissions(query: {
  status?: CommissionStatus;
  cursor?: string;
}): Promise<PaginatedResult<CustomRequest>> {
  const where: WhereClause[] = query.status ? [{ field: "status", op: "==", value: query.status }] : [];
  const docs = await getDb().list<CustomRequest>(COMMISSIONS, {
    where,
    orderByField: "createdAt",
    orderDirection: "desc",
    limit: PAGE_SIZE,
    cursor: query.cursor,
  });
  return {
    items: docs.map((d) => current(d.data)),
    nextCursor: docs.length === PAGE_SIZE ? docs[docs.length - 1].id : null,
  };
}

export async function setQuote(
  id: string,
  input: { price: number; advancePercent: number; estimatedDays: number; note?: string; validUntilDays: number }
): Promise<CustomRequest> {
  const quoted = await edit(id, (c) => {
    // Not once accepted: the customer may already be paying the agreed amount.
    if (!["submitted", "quoted", "expired", "rejected"].includes(c.status)) {
      throw httpError(409, "CANNOT_QUOTE", "The price can no longer be changed for this commission.");
    }
    const now = Date.now();
    const { validUntilDays, ...quote } = input;
    return {
      ...moveTo(c, "quoted"),
      quote: {
        ...quote,
        quotedAt: new Date(now).toISOString(),
        validUntil: new Date(now + validUntilDays * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
  });
  await notifyCustomer(quoted, "Your quote is ready");
  return quoted;
}

const CUSTOMER_SUBJECTS: Partial<Record<CommissionStatus, string>> = {
  in_progress: "Your artwork has been started",
  ready: "Your artwork is ready",
  paid_full: "Your artwork is ready",
  shipped: "Your artwork is on its way",
  cancelled: "Your commission was cancelled",
};

export async function changeCommissionStatus(
  id: string,
  status: CommissionStatus,
  extra: { note?: string; tracking?: OrderTracking } = {}
): Promise<CustomRequest> {
  const updated = await edit(id, async (c, tx) => {
    if (!nextCommissionStatuses(c.status).includes(status)) {
      throw httpError(409, "INVALID_STATUS_CHANGE", `This commission cannot go from ${c.status} to ${status}.`);
    }
    if (status === "cancelled") {
      // Cancelled but paid orders appear in the admin "Refund needed" list.
      const paid = await Promise.all(c.paidOrderIds.map((orderId) => tx.get<Order>(ORDERS, orderId)));
      const at = new Date().toISOString();
      for (const doc of paid) {
        if (doc) tx.set(ORDERS, doc.id, withStatus(doc.data, "cancelled", at, "Commission cancelled"));
      }
    }
    // Nothing left to pay when the advance covered the full price.
    const fullyPaid = status === "ready" && c.quote && commissionBalance(c.quote).balance === 0;
    const next = moveTo(c, fullyPaid ? "paid_full" : status, extra.note);
    return extra.tracking ? { ...next, tracking: extra.tracking } : next;
  });
  const subject = CUSTOMER_SUBJECTS[updated.status];
  if (subject) await notifyCustomer(updated, subject);
  return updated;
}

export async function sendArtistMessage(id: string, text: string): Promise<CustomRequest> {
  const updated = await edit(id, (c) => withMessage(c, "admin", text));
  await notifyCustomer(updated, "New message from Vybhavi");
  return updated;
}

export async function addProgressImage(
  id: string,
  image: { url: string; publicId: string; caption?: string }
): Promise<CustomRequest> {
  assertOwnUploads([image], "commissions");
  const updated = await edit(id, (c) => {
    if (c.progressImages.length >= MAX_PROGRESS_IMAGES) {
      throw httpError(409, "TOO_MANY_IMAGES", `You can add up to ${MAX_PROGRESS_IMAGES} progress photos.`);
    }
    const at = new Date().toISOString();
    const entry = { url: image.url, caption: image.caption, at };
    return { ...c, progressImages: [...c.progressImages, entry], updatedAt: at };
  });
  await notifyCustomer(updated, "A new photo of your artwork");
  return updated;
}
