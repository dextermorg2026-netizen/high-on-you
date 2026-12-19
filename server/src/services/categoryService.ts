import { getDb } from "../lib/db";
import { Category } from "@art-store/shared";

const COLLECTION = "categories";

export async function listCategories(): Promise<Category[]> {
  const db = getDb();
  const docs = await db.list<Category>(COLLECTION, { orderByField: "sortOrder", orderDirection: "asc" });
  return docs.map((d) => d.data);
}

export async function createCategory(input: Omit<Category, "id">): Promise<Category> {
  const db = getDb();
  const existing = await db.list<Category>(COLLECTION, { where: [{ field: "slug", op: "==", value: input.slug }], limit: 1 });
  if (existing.length > 0) {
    throw Object.assign(new Error("A category with this slug already exists."), {
      statusCode: 409,
      code: "SLUG_CONFLICT",
    });
  }
  const data: Category = { ...input, id: "" };
  const created = await db.create<Category>(COLLECTION, data);
  const final = { ...created.data, id: created.id };
  await db.update<Category>(COLLECTION, created.id, { id: created.id });
  return final;
}

export async function updateCategory(id: string, patch: Partial<Category>): Promise<Category> {
  const db = getDb();
  const { id: _ignoreId, ...safePatch } = patch;
  const updated = await db.update<Category>(COLLECTION, id, safePatch);
  return updated.data;
}

export async function deleteCategory(id: string): Promise<void> {
  const db = getDb();
  await db.delete(COLLECTION, id);
}
