import { Router } from "express";
import { AdminOrderListQuerySchema, AdminOrderStatusUpdateSchema, AdminOrderTrackingSchema } from "@art-store/shared";
import { asyncHandler } from "../../middleware/asyncHandler";
import { validateBody, validateQuery } from "../../middleware/validate";
import { AdminOrderQuery, changeOrderStatus, listAllOrders } from "../../services/adminOrderService";

export const adminOrdersRouter = Router();

adminOrdersRouter.get(
  "/",
  validateQuery(AdminOrderListQuerySchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await listAllOrders(req.query as unknown as AdminOrderQuery) });
  })
);

adminOrdersRouter.patch(
  "/:id/status",
  validateBody(AdminOrderStatusUpdateSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await changeOrderStatus(req.params.id, req.body.status, { note: req.body.note }) });
  })
);

// Adding tracking details is what marks an order as shipped.
adminOrdersRouter.post(
  "/:id/ship",
  validateBody(AdminOrderTrackingSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await changeOrderStatus(req.params.id, "shipped", { tracking: req.body }) });
  })
);
