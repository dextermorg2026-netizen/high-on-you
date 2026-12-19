import { Router } from "express";
import {
  AdminCommissionListQuerySchema,
  AdminCommissionStatusUpdateSchema,
  AdminOrderTrackingSchema,
  AdminProgressImageSchema,
  AdminQuoteRequestSchema,
  CommissionMessageRequestSchema,
} from "@art-store/shared";
import type { CommissionStatus } from "@art-store/shared";
import { httpError } from "../../lib/httpError";
import { asyncHandler } from "../../middleware/asyncHandler";
import { validateBody, validateQuery } from "../../middleware/validate";
import {
  addProgressImage,
  changeCommissionStatus,
  getCommission,
  listAllCommissions,
  sendArtistMessage,
  setQuote,
} from "../../services/commissionService";

export const adminCommissionsRouter = Router();

adminCommissionsRouter.get(
  "/",
  validateQuery(AdminCommissionListQuerySchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await listAllCommissions(req.query as { status?: CommissionStatus; cursor?: string }) });
  })
);

adminCommissionsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json({ data: await getCommission(req.params.id) });
  })
);

adminCommissionsRouter.post(
  "/:id/quote",
  validateBody(AdminQuoteRequestSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await setQuote(req.params.id, req.body) });
  })
);

adminCommissionsRouter.patch(
  "/:id/status",
  validateBody(AdminCommissionStatusUpdateSchema),
  asyncHandler(async (req, res) => {
    if (req.body.status === "shipped") throw httpError(400, "TRACKING_REQUIRED", "Add tracking details to ship.");
    res.json({ data: await changeCommissionStatus(req.params.id, req.body.status, { note: req.body.note }) });
  })
);

adminCommissionsRouter.post(
  "/:id/ship",
  validateBody(AdminOrderTrackingSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await changeCommissionStatus(req.params.id, "shipped", { tracking: req.body }) });
  })
);

adminCommissionsRouter.post(
  "/:id/messages",
  validateBody(CommissionMessageRequestSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await sendArtistMessage(req.params.id, req.body.text) });
  })
);

adminCommissionsRouter.post(
  "/:id/progress-images",
  validateBody(AdminProgressImageSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await addProgressImage(req.params.id, req.body) });
  })
);
