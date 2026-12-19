import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { CustomRequest, Order } from "@art-store/shared";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "art-store-commissions-"));
Object.assign(process.env, {
  DEV_DATA_DIR: dataDir,
  NODE_ENV: "test",
  FIREBASE_PROJECT_ID: "",
  FIREBASE_CLIENT_EMAIL: "",
  FIREBASE_PRIVATE_KEY: "",
  RAZORPAY_KEY_ID: "rzp_test_fake",
  RAZORPAY_KEY_SECRET: "test-key-secret",
  CLOUDINARY_CLOUD_NAME: "testcloud",
  CLOUDINARY_API_KEY: "1",
  CLOUDINARY_API_SECRET: "test-secret",
  RESEND_API_KEY: "",
  ADMIN_EMAIL: "",
});

const alice = { uid: "alice", name: "Alice", email: "alice@example.com" };
const bob = { uid: "bob", name: "Bob", email: "bob@example.com" };
const request = { description: "A portrait of our dog.", referenceImages: [], size: "A4", medium: "Pencil", framed: false };
const quote = { price: 500100, advancePercent: 50, estimatedDays: 10, validUntilDays: 7 };
const upload = {
  url: "https://res.cloudinary.com/testcloud/image/upload/v1/art-store/commissions/a.jpg",
  publicId: "art-store/commissions/a",
};

let server: Server;
let baseUrl: string;
let commissions: typeof import("../src/services/commissionService");
let orders: typeof import("../src/services/orderService");
let gateway: typeof import("../src/lib/razorpay").paymentGateway;
let db: import("../src/lib/db").DataStore;
let addressId: string;
let count = 0;

before(async () => {
  const { default: app } = await import("../src/index");
  commissions = await import("../src/services/commissionService");
  orders = await import("../src/services/orderService");
  gateway = (await import("../src/lib/razorpay")).paymentGateway;
  db = (await import("../src/lib/db")).getDb();
  const { addAddress } = await import("../src/services/userService");
  const profile = await addAddress(alice, {
    name: "Alice",
    phone: "9876543210",
    line1: "12 Test Street",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560001",
    isDefault: true,
  });
  addressId = profile.addresses[0].id;
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  process.env.NODE_ENV = "development"; // enables the mock tokens
});

beforeEach(() => {
  gateway.createOrder = async () => `order_c${++count}`;
  gateway.findCapturedPayment = async () => null;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const hasCode = (code: string) => (err: unknown) => (err as { code?: string }).code === code;
const pay = (o: Order) => orders.confirmPayment(o.id, { id: `pay_${o.id}`, amount: o.total, currency: "INR" });
const statusOf = async (id: string) => (await commissions.getCommission(id)).status;

async function quoted(overrides: Partial<typeof quote> = {}): Promise<CustomRequest> {
  const c = await commissions.createCommission(alice, request);
  return commissions.setQuote(c.id, { ...quote, ...overrides });
}

test("full journey: quote, advance, painting, balance, delivery", async () => {
  const c = await quoted();
  const advance = await commissions.acceptQuote(alice, c.id, addressId);
  assert.equal(advance.total, 250100); // half of 5,001 rupees, rounded up to a whole rupee
  assert.equal(await statusOf(c.id), "accepted");
  assert.equal((await pay(advance)).status, "confirmed");
  assert.equal(await statusOf(c.id), "advance_paid");

  await commissions.changeCommissionStatus(c.id, "in_progress");
  await assert.rejects(commissions.payBalance(alice, c.id), hasCode("NOT_PAYABLE"));
  await commissions.changeCommissionStatus(c.id, "ready");
  await assert.rejects(commissions.changeCommissionStatus(c.id, "shipped"), hasCode("INVALID_STATUS_CHANGE"));
  const balance = await commissions.payBalance(alice, c.id);
  assert.equal(advance.total + balance.total, quote.price);
  await pay(balance);

  await commissions.changeCommissionStatus(c.id, "shipped", { tracking: { courier: "Post", trackingId: "X1" } });
  const done = await commissions.changeCommissionStatus(c.id, "delivered");
  assert.equal(done.amountPaid, quote.price);
  assert.deepEqual(
    done.statusHistory.map((h) => h.status),
    ["submitted", "quoted", "accepted", "advance_paid", "in_progress", "ready", "paid_full", "shipped", "delivered"]
  );
});

test("a full advance leaves nothing to pay at the end", async () => {
  const c = await quoted({ advancePercent: 100 });
  await pay(await commissions.acceptQuote(alice, c.id, addressId));
  await commissions.changeCommissionStatus(c.id, "in_progress");
  assert.equal((await commissions.changeCommissionStatus(c.id, "ready")).status, "paid_full");
});

test("an open payment is reused, and a new one starts after it expires", async () => {
  const c = await quoted();
  const first = await commissions.acceptQuote(alice, c.id, addressId);
  assert.equal((await commissions.acceptQuote(alice, c.id, addressId)).id, first.id);
  await db.update<Order>("orders", first.id, { reservedUntil: "2020-01-01T00:00:00.000Z" });
  await orders.releaseExpiredOrders();
  const second = await commissions.acceptQuote(alice, c.id, addressId);
  assert.notEqual(second.id, first.id);

  // Paying both: the first to arrive counts, the other is flagged for refund.
  assert.equal((await pay(first)).status, "confirmed");
  const duplicate = await pay(second);
  assert.deepEqual([duplicate.status, duplicate.payment.status], ["cancelled", "paid"]);
  assert.equal((await commissions.getCommission(c.id)).amountPaid, first.total);
});

test("repeated payment reports count once", async () => {
  const c = await quoted();
  const order = await commissions.acceptQuote(alice, c.id, addressId);
  await pay(order);
  await pay(order);
  const saved = await commissions.getCommission(c.id);
  assert.equal(saved.amountPaid, order.total);
  assert.deepEqual(saved.paidOrderIds, [order.id]);
});

test("expired quotes cannot be accepted but can be renewed", async () => {
  const c = await quoted();
  await db.update<CustomRequest>("customRequests", c.id, {
    quote: { ...c.quote!, validUntil: "2020-01-01T00:00:00.000Z" },
  });
  assert.equal(await statusOf(c.id), "expired");
  await assert.rejects(commissions.acceptQuote(alice, c.id, addressId), hasCode("QUOTE_EXPIRED"));
  assert.equal((await commissions.setQuote(c.id, quote)).status, "quoted");
});

test("the price is fixed once accepted", async () => {
  const c = await quoted();
  await commissions.acceptQuote(alice, c.id, addressId);
  await assert.rejects(commissions.setQuote(c.id, { ...quote, price: 999900 }), hasCode("CANNOT_QUOTE"));
});

test("cancelling a paid commission lists its payment for refund", async () => {
  const { listAllOrders } = await import("../src/services/adminOrderService");
  const c = await quoted();
  const order = await commissions.acceptQuote(alice, c.id, addressId);
  await pay(order);
  const toPack = await listAllOrders({ status: "confirmed" });
  assert.ok(!toPack.items.some((o) => o.id === order.id)); // commission payments are not parcels
  await commissions.changeCommissionStatus(c.id, "cancelled");
  assert.ok((await listAllOrders({ needsRefund: true })).items.some((o) => o.id === order.id));
});

test("other customers cannot see, answer or message a commission", async () => {
  const c = await quoted();
  const missing = hasCode("COMMISSION_NOT_FOUND");
  await assert.rejects(commissions.getOwnCommission(bob, c.id), missing);
  await assert.rejects(commissions.rejectQuote(bob, c.id), missing);
  await assert.rejects(commissions.payBalance(bob, c.id), missing);
  await assert.rejects(commissions.sendCustomerMessage(bob, c.id, "hi"), missing);
  assert.equal((await commissions.listOwnCommissions(bob)).length, 0);
});

test("messages record who sent them", async () => {
  const c = await commissions.createCommission(alice, request);
  await commissions.sendCustomerMessage(alice, c.id, "Hello");
  const saved = await commissions.sendArtistMessage(c.id, "Hi Alice");
  assert.deepEqual(saved.messages.map((m) => [m.from, m.text]), [["customer", "Hello"], ["admin", "Hi Alice"]]);
});

test("only images from our own upload folder are accepted", async () => {
  const withImage = (image: typeof upload) =>
    commissions.createCommission(alice, { ...request, referenceImages: [image] });
  assert.equal((await withImage(upload)).referenceImages.length, 1);
  for (const url of [
    "https://evil.example/a.jpg",
    "https://res.cloudinary.com/othercloud/image/upload/v1/art-store/commissions/a.jpg",
  ]) {
    await assert.rejects(withImage({ ...upload, url }), hasCode("INVALID_IMAGE"));
  }
  await assert.rejects(withImage({ ...upload, publicId: "art-store/products/a" }), hasCode("INVALID_IMAGE"));
});

test("customers can sign uploads for commissions but not for shop products", async () => {
  const sign = (folder: string, token: string) =>
    fetch(`${baseUrl}/uploads/sign`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ folder }),
    });
  const ok = await sign("commissions", "mock-customer-token");
  assert.equal(ok.status, 200);
  const { data } = (await ok.json()) as { data: { allowedFormats: string } };
  assert.equal(data.allowedFormats, "jpg,png,webp,heic");
  assert.equal((await sign("products", "mock-customer-token")).status, 403);
  assert.equal((await sign("products", "mock-admin-token")).status, 200);
});
