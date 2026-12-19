import { Router } from "express";
import { healthRouter } from "./health";
import { productsRouter } from "./products";
import { categoriesRouter } from "./categories";
import { settingsRouter } from "./settings";
import { uploadsRouter } from "./uploads";
import { adminRouter } from "./admin";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/products", productsRouter);
apiRouter.use("/categories", categoriesRouter);
apiRouter.use("/settings", settingsRouter);
apiRouter.use("/uploads", uploadsRouter);
apiRouter.use("/admin", adminRouter);

// Stub placeholders for subsequent phases
// /api/v1/checkout, /api/v1/orders, /api/v1/payments, /api/v1/commissions, /api/v1/webhooks, /api/v1/me
