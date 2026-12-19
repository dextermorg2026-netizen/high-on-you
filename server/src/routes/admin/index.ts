import { Router } from "express";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import { adminProductsRouter } from "./products";
import { adminCategoriesRouter } from "./categories";
import { adminOrdersRouter } from "./orders";
import { adminCommissionsRouter } from "./commissions";
import { adminSettingsRouter } from "./settings";

export const adminRouter = Router();

// All /admin/* routes require a valid session AND the admin custom claim.
adminRouter.use(requireAuth, requireAdmin);

adminRouter.use("/products", adminProductsRouter);
adminRouter.use("/categories", adminCategoriesRouter);
adminRouter.use("/orders", adminOrdersRouter);
adminRouter.use("/commissions", adminCommissionsRouter);
adminRouter.use("/settings", adminSettingsRouter);
