import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { validateQuery } from "../middleware/validate";
import { ProductListQuerySchema } from "@art-store/shared";
import { listProducts, getProductBySlug } from "../services/productService";

export const productsRouter = Router();

type ProductListQuery = z.infer<typeof ProductListQuerySchema>;

productsRouter.get(
  "/",
  validateQuery(ProductListQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = req.query as unknown as ProductListQuery;
      const result = await listProducts(query, { publicOnly: true });
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  }
);

productsRouter.get("/:slug", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await getProductBySlug(req.params.slug, { publicOnly: true });
    if (!product) {
      res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND", message: "Artwork not found." } });
      return;
    }
    res.json({ data: product });
  } catch (err) {
    next(err);
  }
});
