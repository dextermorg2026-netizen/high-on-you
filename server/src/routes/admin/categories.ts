import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { validateBody } from "../../middleware/validate";
import { CategoryCreateSchema, CategoryUpdateSchema } from "@art-store/shared";
import { listCategories, createCategory, updateCategory, deleteCategory } from "../../services/categoryService";

export const adminCategoriesRouter = Router();

type CategoryCreateInput = z.infer<typeof CategoryCreateSchema>;
type CategoryUpdateInput = z.infer<typeof CategoryUpdateSchema>;

adminCategoriesRouter.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await listCategories();
    res.json({ data: categories });
  } catch (err) {
    next(err);
  }
});

adminCategoriesRouter.post(
  "/",
  validateBody(CategoryCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const category = await createCategory(req.body as CategoryCreateInput);
      res.status(201).json({ data: category });
    } catch (err) {
      next(err);
    }
  }
);

adminCategoriesRouter.patch(
  "/:id",
  validateBody(CategoryUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const category = await updateCategory(req.params.id, req.body as CategoryUpdateInput);
      res.json({ data: category });
    } catch (err) {
      next(err);
    }
  }
);

adminCategoriesRouter.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await deleteCategory(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
