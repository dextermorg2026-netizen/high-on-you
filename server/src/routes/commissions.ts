import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  CommissionAcceptRequestSchema,
  CommissionCreateRequestSchema,
  CommissionMessageRequestSchema,
} from "@art-store/shared";
import { asyncHandler } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import {
  acceptQuote,
  createCommission,
  getOwnCommission,
  listOwnCommissions,
  payBalance,
  rejectQuote,
  sendCustomerMessage,
} from "../services/commissionService";

export const commissionsRouter = Router();

// New requests and messages each email Vybhavi, so keep them to a sensible number.
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMIT_EXCEEDED", message: "Please wait a few minutes before trying again." } },
});

commissionsRouter.use(requireAuth);

commissionsRouter.post(
  "/",
  writeLimiter,
  validateBody(CommissionCreateRequestSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await createCommission(req.user!, req.body) });
  })
);

commissionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ data: await listOwnCommissions(req.user!) });
  })
);

commissionsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json({ data: await getOwnCommission(req.user!, req.params.id) });
  })
);

commissionsRouter.post(
  "/:id/accept",
  writeLimiter,
  validateBody(CommissionAcceptRequestSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await acceptQuote(req.user!, req.params.id, req.body.addressId) });
  })
);

commissionsRouter.post(
  "/:id/reject",
  asyncHandler(async (req, res) => {
    res.json({ data: await rejectQuote(req.user!, req.params.id) });
  })
);

commissionsRouter.post(
  "/:id/pay-balance",
  writeLimiter,
  asyncHandler(async (req, res) => {
    res.json({ data: await payBalance(req.user!, req.params.id) });
  })
);

commissionsRouter.post(
  "/:id/messages",
  writeLimiter,
  validateBody(CommissionMessageRequestSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await sendCustomerMessage(req.user!, req.params.id, req.body.text) });
  })
);
