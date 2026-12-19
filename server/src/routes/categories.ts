import { Router, Request, Response, NextFunction } from "express";
import { listCategories } from "../services/categoryService";

export const categoriesRouter = Router();

categoriesRouter.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await listCategories();
    res.json({ data: categories });
  } catch (err) {
    next(err);
  }
});
