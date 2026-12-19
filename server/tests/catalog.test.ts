import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// Set before the app is loaded (hence the dynamic import below): blank Firebase
// credentials force the dev store, and DEV_DATA_DIR keeps it off real local data.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "art-store-test-"));
process.env.DEV_DATA_DIR = dataDir;
process.env.NODE_ENV = "test";
process.env.FIREBASE_PROJECT_ID = "";
process.env.FIREBASE_CLIENT_EMAIL = "";
process.env.FIREBASE_PRIVATE_KEY = "";

let server: Server;
let baseUrl: string;
let categoryId: string;

async function titles(query: string): Promise<string[]> {
  const res = await fetch(`${baseUrl}/products?${query}`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: { items: Array<{ title: string }> } };
  return body.data.items.map((p) => p.title).sort();
}

before(async () => {
  const { default: app } = await import("../src/index");
  const { createCategory } = await import("../src/services/categoryService");
  const { createProduct } = await import("../src/services/productService");

  const sketches = await createCategory({ name: "Sketches", slug: "sketches", sortOrder: 0 });
  const canvas = await createCategory({ name: "Canvas", slug: "canvas", sortOrder: 1 });
  categoryId = sketches.id;

  const base = {
    description: "A test artwork description.",
    tags: [],
    type: "ready" as const,
    price: 100000,
    stock: 1,
    images: [],
    dimensions: { width: 10, height: 10, unit: "cm" as const },
    medium: "Pencil",
    framed: false,
  };
  await createProduct({ ...base, title: "Public Sketch", categoryId: sketches.id, status: "published" });
  await createProduct({ ...base, title: "Public Canvas", categoryId: canvas.id, status: "published" });
  await createProduct({ ...base, title: "Draft Sketch", categoryId: sketches.id, status: "draft" });
  await createProduct({ ...base, title: "Sold Sketch", categoryId: sketches.id, status: "sold" });
  await createProduct({ ...base, title: "Hidden Sketch", categoryId: sketches.id, status: "hidden" });

  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test("public product list never exposes drafts or hidden artworks", async () => {
  const published = ["Public Canvas", "Public Sketch"];
  assert.deepEqual(await titles(""), published);
  assert.deepEqual(await titles("status=draft"), published);
  assert.deepEqual(await titles("status=hidden"), published);
});

test("draft artwork is not reachable by slug", async () => {
  const res = await fetch(`${baseUrl}/products/draft-sketch`);
  assert.equal(res.status, 404);
});

test("category filter accepts a slug or an id", async () => {
  assert.deepEqual(await titles("category=sketches"), ["Public Sketch"]);
  assert.deepEqual(await titles(`category=${categoryId}`), ["Public Sketch"]);
  assert.deepEqual(await titles("category=unknown"), []);
});

test("search matches every word and never finds drafts", async () => {
  assert.deepEqual(await titles("q=SKETCH"), ["Public Sketch"]);
  assert.deepEqual(await titles("q=pencil%20canvas"), ["Public Canvas"]);
  assert.deepEqual(await titles("q=draft"), []);
  assert.deepEqual(await titles("q=%20"), ["Public Canvas", "Public Sketch"]);
});

test("availability filter separates sold artworks", async () => {
  assert.deepEqual(await titles("availability=available"), ["Public Canvas", "Public Sketch"]);
  assert.deepEqual(await titles("availability=sold"), ["Sold Sketch"]);
  assert.equal((await fetch(`${baseUrl}/products/sold-sketch`)).status, 200);
});

test("a published artwork with no stock becomes sold", async () => {
  const { createProduct, updateProduct, getProductBySlug, deleteProduct } = await import(
    "../src/services/productService"
  );
  const source = await getProductBySlug("public-sketch", { publicOnly: true });
  assert.ok(source);
  const created = await createProduct({ ...source, title: "Stock Test", stock: 0 });
  assert.equal(created.status, "sold");
  assert.equal((await updateProduct(created.id, { stock: 2, status: "published" })).status, "published");
  assert.equal((await updateProduct(created.id, { stock: 0 })).status, "sold");
  assert.equal((await updateProduct(created.id, { status: "draft" })).status, "draft");
  await deleteProduct(created.id);
});

test("admin can still list drafts by status", async () => {
  const { listProducts } = await import("../src/services/productService");
  const result = await listProducts({ status: "draft", sort: "newest", limit: 24 }, { publicOnly: false });
  assert.deepEqual(result.items.map((p) => p.title), ["Draft Sketch"]);
});

test("admin routes reject requests without a token", async () => {
  const res = await fetch(`${baseUrl}/admin/products`);
  assert.equal(res.status, 401);
});
