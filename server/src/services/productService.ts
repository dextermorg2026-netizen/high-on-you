import { getDb } from "../lib/db";
import { Category, Product, PaginatedResult } from "@art-store/shared";

const COLLECTION = "products";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export interface ProductListQuery {
  category?: string;
  status?: string;
  type?: string;
  sort: "newest" | "price_asc" | "price_desc";
  cursor?: string;
  limit: number;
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
    where.push({ field: "status", op: "==" as const, value: "published" });
  } else if (query.status) {
    where.push({ field: "status", op: "==" as const, value: query.status });
  }

  const orderByField = query.sort === "newest" ? "createdAt" : "price";
  const orderDirection = query.sort === "price_asc" ? "asc" : "desc";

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
  if (opts.publicOnly && product.status !== "published") return null;
  return product;
}

export async function getProductById(id: string): Promise<Product | null> {
  const db = getDb();
  const doc = await db.get<Product>(COLLECTION, id);
  return doc?.data || null;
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
  const data: Product = { ...input, id: "", slug, createdAt: now, updatedAt: now };
  const created = await db.create<Product>(COLLECTION, data);
  const final = { ...created.data, id: created.id };
  await db.update<Product>(COLLECTION, created.id, { id: created.id });
  return final;
}

export async function updateProduct(id: string, patch: Partial<Product>): Promise<Product> {
  const db = getDb();
  const { id: _ignoreId, slug: _ignoreSlug, createdAt: _ignoreCreated, ...safePatch } = patch;
  const updated = await db.update<Product>(COLLECTION, id, {
    ...safePatch,
    updatedAt: new Date().toISOString(),
  });
  return updated.data;
}

export async function deleteProduct(id: string): Promise<void> {
  const db = getDb();
  await db.delete(COLLECTION, id);
}
