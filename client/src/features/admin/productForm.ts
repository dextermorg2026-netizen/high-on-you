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
  images: ProductImage[];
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
  images: [],
};

export function productToForm(product: Product, categoryIds: string[]): ProductFormState {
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
    images: product.images,
  };
}

/**
 * Builds the API payload. Pass the product being edited so that only a changed
 * stock or status is sent.
 */
export function formToPayload(form: ProductFormState, existing?: Product) {
  const stock = parseInt(form.stock, 10);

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
    images: form.images.map((image) => ({ ...image, alt: image.alt.trim() || form.title })),
  };
}
