import { test } from "node:test";
import assert from "node:assert/strict";
import type { Product } from "@art-store/shared";
import { emptyForm, formToPayload, productToForm } from "./productForm";

const product: Product = {
  id: "p1",
  title: "Sunset",
  slug: "sunset",
  description: "A painting of a sunset.",
  categoryId: "cat1",
  tags: ["river"],
  type: "ready",
  price: 123450,
  stock: 0,
  status: "sold",
  images: [
    { url: "https://example.com/a.jpg", publicId: "art/a", width: 1200, height: 1500, alt: "Front" },
    { url: "https://example.com/b.jpg", publicId: "art/b", width: 900, height: 900, alt: "Side" },
  ],
  dimensions: { width: 40, height: 50, unit: "cm" },
  medium: "Acrylic on canvas",
  framed: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

test("opening and saving without edits changes nothing", () => {
  const payload = formToPayload(productToForm(product, ["cat1"]), product);
  for (const [key, value] of Object.entries(payload)) {
    assert.deepEqual(value, product[key as keyof Product], key);
  }
});

test("unchanged stock and status are not sent, so a sale made meanwhile is kept", () => {
  const form = productToForm(product, ["cat1"]);
  const unchanged = formToPayload(form, product);
  assert.ok(!("stock" in unchanged) && !("status" in unchanged));
  const restocked = formToPayload({ ...form, stock: "2", status: "published" }, product);
  assert.deepEqual([restocked.stock, restocked.status], [2, "published"]);
});

test("replacing the cover keeps the other images", () => {
  const form = { ...productToForm(product, ["cat1"]), imageUrl: "https://example.com/new.jpg" };
  const { images } = formToPayload(form, product);
  assert.equal(images[0].url, "https://example.com/new.jpg");
  assert.notEqual(images[0].publicId, "art/a");
  assert.deepEqual(images.slice(1), product.images.slice(1));
});

test("an unknown category is cleared so a valid one must be chosen", () => {
  assert.equal(productToForm(product, ["other"]).categoryId, "");
});

test("rupees become integer paise and blank stock defaults to 1", () => {
  const payload = formToPayload({ ...emptyForm, priceInr: "19.99", stock: "" });
  assert.equal(payload.price, 1999);
  assert.equal(payload.stock, 1);
});
