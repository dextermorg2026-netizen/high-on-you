import Razorpay from "razorpay";
import crypto from "crypto";
import dotenv from "dotenv";
import { httpError } from "./httpError";

dotenv.config();

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

const razorpay = keyId && keySecret ? new Razorpay({ key_id: keyId, key_secret: keySecret }) : null;

function client(): Razorpay {
  if (!razorpay) throw httpError(503, "PAYMENTS_NOT_CONFIGURED", "Online payments are not available right now.");
  return razorpay;
}

export interface CapturedPayment {
  id: string;
  amount: number; // paise
  currency: string;
}

/** Every network call to Razorpay goes through this object, so tests can replace it. */
export const paymentGateway = {
  async createOrder(amountPaise: number, receipt: string): Promise<string> {
    const order = await client().orders.create({ amount: amountPaise, currency: "INR", receipt });
    return order.id;
  },

  /** The captured payment for a Razorpay order, or null if it has not been paid. */
  async findCapturedPayment(razorpayOrderId: string): Promise<CapturedPayment | null> {
    const { items } = await client().orders.fetchPayments(razorpayOrderId);
    const paid = items.find((p) => p.status === "captured");
    return paid ? { id: paid.id, amount: Number(paid.amount), currency: paid.currency } : null;
  },
};

function signatureMatches(payload: string | Buffer, secret: string, signature: string): boolean {
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(payload).digest("hex"));
  const received = Buffer.from(signature);
  // timingSafeEqual throws when lengths differ, so check that first.
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

export function verifyPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  if (!keySecret) return false;
  return signatureMatches(
    `${params.razorpayOrderId}|${params.razorpayPaymentId}`,
    keySecret,
    params.razorpaySignature
  );
}

export function verifyWebhookSignature(rawBody: Buffer | undefined, signature: string | undefined): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret || !signature || !rawBody) return false;
  return signatureMatches(rawBody, webhookSecret, signature);
}
