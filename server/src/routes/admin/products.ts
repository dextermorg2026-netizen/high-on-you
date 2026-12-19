import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { validateBody, validateQuery } from "../../middleware/validate";
import { ProductCreateSchema, ProductUpdateSchema, ProductListQuerySchema } from "@art-store/shared";
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../../services/productService";

export const adminProductsRouter = Router();

type ProductListQuery = z.infer<typeof ProductListQuerySchema>;
type ProductCreateInput = z.infer<typeof ProductCreateSchema>;
type ProductUpdateInput = z.infer<typeof ProductUpdateSchema>;

adminProductsRouter.get(
  "/",
  validateQuery(ProductListQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = req.query as unknown as ProductListQuery;
      const result = await listProducts(query, { publicOnly: false });
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminProductsRouter.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND", message: "Artwork not found." } });
      return;
    }
    res.json({ data: product });
  } catch (err) {
    next(err);
  }
});

adminProductsRouter.post(
  "/",
  validateBody(ProductCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = req.body as ProductCreateInput;
      const product = await createProduct(input);
      res.status(201).json({ data: product });
    } catch (err) {
      next(err);
    }
  }
);

adminProductsRouter.patch(
  "/:id",
  validateBody(ProductUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const patch = req.body as ProductUpdateInput;
      const product = await updateProduct(req.params.id, patch);
      res.json({ data: product });
    } catch (err) {
      next(err);
    }
  }
);

adminProductsRouter.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await deleteProduct(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
