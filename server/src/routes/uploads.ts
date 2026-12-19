import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { UploadSignRequestSchema } from "@art-store/shared";
import { httpError } from "../lib/httpError";
import { signUpload } from "../services/uploadService";

export const uploadsRouter = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many upload requests. Please slow down." } },
});

uploadsRouter.post(
  "/sign",
  uploadLimiter,
  requireAuth,
  validateBody(UploadSignRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { folder } = req.body as { folder: "products" | "commissions" };
      if (folder === "products" && !req.user?.admin) {
        throw httpError(403, "FORBIDDEN", "Only the artist can upload shop images.");
      }
      const params = signUpload(folder);
      res.json({ data: params });
    } catch (err) {
      next(err);
    }
  }
);
