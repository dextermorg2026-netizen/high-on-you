import { CheckoutQuote, OrderItem, PaymentMethod, Product, SiteSettings } from "@art-store/shared";
import { httpError } from "../lib/httpError";

export interface CartLine {
  productId: string;
  qty: number;
}

/** Combines repeated products so each one is checked against stock once. */
export function mergeLines(lines: CartLine[]): CartLine[] {
  const totals = new Map<string, number>();
  for (const { productId, qty } of lines) totals.set(productId, (totals.get(productId) ?? 0) + qty);
  return [...totals].map(([productId, qty]) => ({ productId, qty }));
}

/**
 * Prices a cart from stored products only; nothing from the browser except ids
 * and quantities is used. Throws 409 naming every line that cannot be bought.
 */
export function priceCart(
  lines: CartLine[],
  products: Map<string, Product>,
  settings: SiteSettings,
  paymentMethod: PaymentMethod
): CheckoutQuote {
  if (!settings.storeOpen) {
    throw httpError(409, "STORE_PAUSED", "The store is taking a short break. Please check back soon.");
  }
  if (paymentMethod === "cod" && !settings.codEnabled) {
    throw httpError(400, "COD_UNAVAILABLE", "Cash on delivery is not available.");
  }

  const unavailable: Array<{ productId: string; title?: string; available: number }> = [];
  const items: OrderItem[] = [];
  for (const { productId, qty } of lines) {
    const product = products.get(productId);
    if (!product || product.status !== "published" || product.stock < qty) {
      const visible = product?.status === "published" || product?.status === "sold";
      unavailable.push({
        productId,
        title: visible ? product?.title : undefined, // do not reveal drafts or hidden artworks
        available: product?.status === "published" ? product.stock : 0,
      });
      continue;
    }
    items.push({
      productId,
      titleSnapshot: product.title,
      priceSnapshot: product.price,
      qty,
      imageSnapshot: product.images[0]?.url ?? "",
    });
  }
  if (unavailable.length > 0) {
    throw httpError(409, "ITEMS_UNAVAILABLE", "Some artworks in your cart are no longer available.", unavailable);
  }

  const subtotal = items.reduce((sum, i) => sum + i.priceSnapshot * i.qty, 0);
  const { flatFee, freeAboveAmount } = settings.shippingRules;
  const shippingFee = subtotal >= freeAboveAmount ? 0 : flatFee;
  const codFee = paymentMethod === "cod" ? settings.codFee : 0;
  return { items, subtotal, shippingFee, codFee, total: subtotal + shippingFee + codFee };
}
