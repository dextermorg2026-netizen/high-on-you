import { Router, Request, Response, NextFunction } from "express";
import { getSettings } from "../services/settingsService";

export const settingsRouter = Router();

settingsRouter.get("/public", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await getSettings();
    res.json({ data: settings });
  } catch (err) {
    next(err);
  }
});
