import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { validateBody } from "../../middleware/validate";
import { SiteSettingsUpdateSchema } from "@art-store/shared";
import { getSettings, updateSettings } from "../../services/settingsService";

export const adminSettingsRouter = Router();

type SettingsUpdateInput = z.infer<typeof SiteSettingsUpdateSchema>;

adminSettingsRouter.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await getSettings();
    res.json({ data: settings });
  } catch (err) {
    next(err);
  }
});

adminSettingsRouter.patch(
  "/",
  validateBody(SiteSettingsUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const settings = await updateSettings(req.body as SettingsUpdateInput);
      res.json({ data: settings });
    } catch (err) {
      next(err);
    }
  }
);
