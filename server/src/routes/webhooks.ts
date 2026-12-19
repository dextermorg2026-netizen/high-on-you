import { Request, Router } from "express";
import { WebhookEvent } from "@art-store/shared";
import { getDb } from "../lib/db";
import { httpError } from "../lib/httpError";
import { verifyWebhookSignature } from "../lib/razorpay";
import { asyncHandler } from "../middleware/asyncHandler";
import { confirmPayment, findOrderByRazorpayId } from "../services/orderService";

const EVENTS = "webhookEvents";

interface RazorpayEvent {
  event?: string;
  payload?: {
    payment?: { entity?: { id: string; order_id?: string | null; amount: number; currency: string } };
  };
}

export const webhooksRouter = Router();

webhooksRouter.post(
  "/razorpay",
  asyncHandler(async (req, res) => {
    const { rawBody } = req as Request & { rawBody?: Buffer };
    if (!verifyWebhookSignature(rawBody, req.get("x-razorpay-signature"))) {
      throw httpError(400, "INVALID_SIGNATURE", "Invalid webhook signature.");
    }
    const eventId = req.get("x-razorpay-event-id");
    if (eventId && (await getDb().get(EVENTS, eventId))) {
      res.json({ data: { received: true } });
      return;
    }

    const body = req.body as RazorpayEvent;
    const payment = body.payload?.payment?.entity;
    // payment.failed needs no action: the customer can retry until the reservation ends.
    if (body.event === "payment.captured" && payment?.order_id) {
      const order = await findOrderByRazorpayId(payment.order_id);
      if (order) await confirmPayment(order.id, payment);
      else console.error(`[Webhook] No order found for captured payment ${payment.id}.`);
    }

    // Recorded last: if anything above fails, Razorpay retries, and confirmPayment is repeat-safe.
    if (eventId) {
      const record: WebhookEvent = {
        id: eventId,
        type: body.event ?? "unknown",
        processedAt: new Date().toISOString(),
      };
      await getDb().create(EVENTS, record, eventId);
    }
    res.json({ data: { received: true } });
  })
);
