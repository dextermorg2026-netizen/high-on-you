import { Router } from "express";
import { healthRouter } from "./health";
import { productsRouter } from "./products";
import { categoriesRouter } from "./categories";
import { settingsRouter } from "./settings";
import { uploadsRouter } from "./uploads";
import { meRouter } from "./me";
import { checkoutRouter, ordersRouter, paymentsRouter } from "./orders";
import { commissionsRouter } from "./commissions";
import { webhooksRouter } from "./webhooks";
import { adminRouter } from "./admin";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/products", productsRouter);
apiRouter.use("/categories", categoriesRouter);
apiRouter.use("/settings", settingsRouter);
apiRouter.use("/uploads", uploadsRouter);
apiRouter.use("/me", meRouter);
apiRouter.use("/checkout", checkoutRouter);
apiRouter.use("/orders", ordersRouter);
apiRouter.use("/payments", paymentsRouter);
apiRouter.use("/commissions", commissionsRouter);
apiRouter.use("/webhooks", webhooksRouter);
apiRouter.use("/admin", adminRouter);

