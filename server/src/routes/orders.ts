import { Router } from "express";
import rateLimit from "express-rate-limit";
import { CheckoutQuoteRequestSchema, CreateOrderRequestSchema, PaymentVerifyRequestSchema } from "@art-store/shared";
import { httpError } from "../lib/httpError";
import { verifyPaymentSignature } from "../lib/razorpay";
import { asyncHandler } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { cancelOwnOrder, createOrder, getOwnOrder, listOwnOrders, quoteCart } from "../services/orderService";

// Stricter than the global limit: each order reserves stock.
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many orders started. Please wait a few minutes." } },
});

export const checkoutRouter = Router();

checkoutRouter.post(
  "/quote",
  requireAuth,
  validateBody(CheckoutQuoteRequestSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await quoteCart(req.body.items, req.body.paymentMethod) });
  })
);

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

ordersRouter.post(
  "/",
  orderLimiter,
  validateBody(CreateOrderRequestSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await createOrder(req.user!, req.body) });
  })
);

ordersRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ data: await listOwnOrders(req.user!) });
  })
);

ordersRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json({ data: await getOwnOrder(req.user!, req.params.id) });
  })
);

ordersRouter.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    res.json({ data: await cancelOwnOrder(req.user!, req.params.id) });
  })
);

export const paymentsRouter = Router();

/**
 * Called when Razorpay Checkout returns. A valid signature proves the response is
 * genuine; getOwnOrder then confirms the order once Razorpay reports the money captured.
 */
paymentsRouter.post(
  "/verify",
  requireAuth,
  validateBody(PaymentVerifyRequestSchema),
  asyncHandler(async (req, res) => {
    if (!verifyPaymentSignature(req.body)) {
      throw httpError(400, "INVALID_SIGNATURE", "We could not verify this payment.");
    }
    const order = await getOwnOrder(req.user!, req.body.orderId);
    if (order.payment.razorpayOrderId !== req.body.razorpayOrderId) {
      throw httpError(400, "PAYMENT_MISMATCH", "This payment belongs to a different order.");
    }
    res.json({ data: order });
  })
);
