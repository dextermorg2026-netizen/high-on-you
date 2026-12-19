import { getDb } from "../lib/db";
import { Category, Product, ProductStatus, PaginatedResult } from "@art-store/shared";

const COLLECTION = "products";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export interface ProductListQuery {
  q?: string;
  category?: string;
  status?: string;
  type?: string;
  availability?: "available" | "sold";
  sort: "newest" | "price_asc" | "price_desc";
  cursor?: string;
  limit: number;
}

// Firestore has no text search. One artist's catalog is small enough to filter here.
const SEARCH_LIMIT = 500;

function matchesSearch(product: Product, words: string[]): boolean {
  const text = [product.title, product.medium, product.description, ...product.tags].join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}

/** Products store a category id, but the storefront filters by slug. Accepts either. */
async function resolveCategoryId(slugOrId: string): Promise<string> {
  const matches = await getDb().list<Category>("categories", {
    where: [{ field: "slug", op: "==", value: slugOrId }],
    limit: 1,
  });
  return matches[0]?.id ?? slugOrId;
}

export async function listProducts(
  query: ProductListQuery,
  opts: { publicOnly: boolean }
): Promise<PaginatedResult<Product>> {
  const db = getDb();
  const where = [];
  if (query.category) {
    where.push({ field: "categoryId", op: "==" as const, value: await resolveCategoryId(query.category) });
  }
  if (query.type) where.push({ field: "type", op: "==" as const, value: query.type });

  if (opts.publicOnly) {
    // Ignore any caller-supplied status: drafts and hidden artworks must never be public.
    where.push({ field: "status", op: "==" as const, value: query.availability === "sold" ? "sold" : "published" });
  } else if (query.status) {
    where.push({ field: "status", op: "==" as const, value: query.status });
  }

  const orderByField = query.sort === "newest" ? "createdAt" : "price";
  const orderDirection = query.sort === "price_asc" ? "asc" : "desc";

  const words = query.q?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  if (words.length > 0) {
    const all = await db.list<Product>(COLLECTION, { where, orderByField, orderDirection, limit: SEARCH_LIMIT });
    return { items: all.map((d) => d.data).filter((p) => matchesSearch(p, words)), nextCursor: null };
  }

  const docs = await db.list<Product>(COLLECTION, {
    where,
    orderByField,
    orderDirection,
    limit: query.limit,
    cursor: query.cursor,
  });

  return {
    items: docs.map((d) => d.data),
    nextCursor: docs.length === query.limit ? docs[docs.length - 1].id : null,
  };
}

export async function getProductBySlug(slug: string, opts: { publicOnly: boolean }): Promise<Product | null> {
  const db = getDb();
  const docs = await db.list<Product>(COLLECTION, { where: [{ field: "slug", op: "==", value: slug }], limit: 1 });
  const product = docs[0]?.data || null;
  if (!product) return null;
  if (opts.publicOnly && product.status !== "published" && product.status !== "sold") return null;
  return product;
}

export async function getProductById(id: string): Promise<Product | null> {
  const db = getDb();
  const doc = await db.get<Product>(COLLECTION, id);
  return doc?.data || null;
}

/** A published artwork with no stock is sold, so the shop can filter on status alone. */
function effectiveStatus(status: ProductStatus, stock: number): ProductStatus {
  return status === "published" && stock <= 0 ? "sold" : status;
}

async function generateUniqueSlug(title: string): Promise<string> {
  const db = getDb();
  const base = slugify(title) || "artwork";
  let slug = base;
  let suffix = 1;
  // small catalog size expected (single-seller store); linear uniqueness check is fine
  while ((await db.list<Product>(COLLECTION, { where: [{ field: "slug", op: "==", value: slug }], limit: 1 })).length > 0) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
  return slug;
}

export async function createProduct(input: Omit<Product, "id" | "slug" | "createdAt" | "updatedAt">): Promise<Product> {
  const db = getDb();
  const slug = await generateUniqueSlug(input.title);
  const now = new Date().toISOString();
  const data: Product = {
    ...input,
    status: effectiveStatus(input.status, input.stock),
    id: "",
    slug,
    createdAt: now,
    updatedAt: now,
  };
  const created = await db.create<Product>(COLLECTION, data);
  const final = { ...created.data, id: created.id };
  await db.update<Product>(COLLECTION, created.id, { id: created.id });
  return final;
}

export async function updateProduct(id: string, patch: Partial<Product>): Promise<Product> {
  const db = getDb();
  const { id: _ignoreId, slug: _ignoreSlug, createdAt: _ignoreCreated, ...safePatch } = patch;
  // A transaction, so an edit cannot overwrite stock that a customer is reserving.
  return db.runTransaction(async (tx) => {
    const existing = await tx.get<Product>(COLLECTION, id);
    if (!existing) {
      throw Object.assign(new Error("Artwork not found."), { statusCode: 404, code: "PRODUCT_NOT_FOUND" });
    }
    const merged: Product = { ...existing.data, ...safePatch, updatedAt: new Date().toISOString() };
    merged.status = effectiveStatus(merged.status, merged.stock);
    tx.set(COLLECTION, id, merged);
    return merged;
  });
}

export async function deleteProduct(id: string): Promise<void> {
  const db = getDb();
  await db.delete(COLLECTION, id);
}
