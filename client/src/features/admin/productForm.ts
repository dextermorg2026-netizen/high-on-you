import type { Product, ProductImage, ProductStatus } from "@art-store/shared";

/** Admin form state. Numbers stay as strings while being typed. */
export interface ProductFormState {
  title: string;
  description: string;
  categoryId: string;
  priceInr: string;
  stock: string;
  status: ProductStatus;
  medium: string;
  width: string;
  height: string;
  unit: "cm" | "in";
  framed: boolean;
  imageUrl: string;
  imageAlt: string;
}

export const emptyForm: ProductFormState = {
  title: "",
  description: "",
  categoryId: "",
  priceInr: "",
  stock: "1",
  status: "published",
  medium: "",
  width: "",
  height: "",
  unit: "cm",
  framed: false,
  imageUrl: "",
  imageAlt: "",
};

export function productToForm(product: Product, categoryIds: string[]): ProductFormState {
  const cover = product.images[0];
  return {
    title: product.title,
    description: product.description,
    // Blank when the category no longer exists, so the required select asks for a valid one.
    categoryId: categoryIds.includes(product.categoryId) ? product.categoryId : "",
    priceInr: String(product.price / 100),
    stock: String(product.stock),
    status: product.status,
    medium: product.medium,
    width: String(product.dimensions.width),
    height: String(product.dimensions.height),
    unit: product.dimensions.unit,
    framed: product.framed,
    imageUrl: cover?.url ?? "",
    imageAlt: cover?.alt ?? "",
  };
}

/**
 * Builds the API payload. Pass the product being edited so that images the form
 * does not show, and the cover's upload details, are kept.
 */
export function formToPayload(form: ProductFormState, existing?: Product) {
  const stock = parseInt(form.stock, 10);
  const oldCover = existing?.images[0];
  const alt = form.imageAlt || form.title;
  const cover: ProductImage =
    oldCover && oldCover.url === form.imageUrl
      ? { ...oldCover, alt }
      : { url: form.imageUrl, publicId: `manual/${Date.now()}`, width: 800, height: 1000, alt };

  const nextStock = Number.isNaN(stock) ? 1 : stock; // 0 is valid and means sold out

  return {
    title: form.title,
    description: form.description || "Original artwork by Vybhavi.",
    categoryId: form.categoryId,
    price: Math.round(parseFloat(form.priceInr) * 100), // rupees to integer paise
    // Left out when unchanged: a customer may have bought the artwork while the form was open.
    ...(existing?.stock === nextStock ? {} : { stock: nextStock }),
    ...(existing?.status === form.status ? {} : { status: form.status }),
    medium: form.medium || "Mixed media",
    framed: form.framed,
    dimensions: {
      width: parseFloat(form.width) || 30,
      height: parseFloat(form.height) || 40,
      unit: form.unit,
    },
    images: [cover, ...(existing?.images.slice(1) ?? [])],
  };
}
