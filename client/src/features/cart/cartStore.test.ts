// Mock localStorage for Node environment to test Zustand persist middleware
const storageMap = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (key: string) => storageMap.get(key) ?? null,
  setItem: (key: string, value: string) => storageMap.set(key, value),
  removeItem: (key: string) => storageMap.delete(key),
  clear: () => storageMap.clear(),
  length: 0,
  key: (_i: number) => null,
};

import test, { describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { useCartStore } from "./cartStore";
import { Product } from "@art-store/shared";

const mockOriginalProduct: Product = {
  id: "prod-original-1",
  title: "Whispering Flora (Original 12x16)",
  slug: "whispering-flora",
  description: "One-of-a-kind acrylic on canvas painting.",
  categoryId: "cat-paintings",
  tags: ["floral", "acrylic", "original"],
  type: "ready",
  price: 450000, // ₹4,500 in integer paise
  stock: 1, // 1-of-1 original artwork
  status: "published",
  images: [
    {
      url: "https://example.com/art1.jpg",
      publicId: "vybhavi/art1",
      width: 1200,
      height: 1600,
      alt: "Whispering Flora painting",
    },
  ],
  dimensions: { width: 30, height: 40, unit: "cm" },
  medium: "Acrylic on stretched canvas",
  framed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const mockMultiStockProduct: Product = {
  id: "prod-print-2",
  title: "Sunset Serenity (Art Print)",
  slug: "sunset-serenity-print",
  description: "Archival paper print.",
  categoryId: "cat-prints",
  tags: ["print", "sunset"],
  type: "ready",
  price: 120000, // ₹1,200 in integer paise
  stock: 5,
  status: "published",
  images: [
    {
      url: "https://example.com/art2.jpg",
      publicId: "vybhavi/art2",
      width: 800,
      height: 1000,
      alt: "Sunset Serenity print",
    },
  ],
  dimensions: { width: 20, height: 25, unit: "cm" },
  medium: "Archival giclée print",
  framed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("TEST-006: Zustand Cart Store Unit Tests", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  test("initial state is empty with 0 items and 0 subtotal", () => {
    const state = useCartStore.getState();
    assert.equal(state.items.length, 0);
    assert.equal(state.totalItems(), 0);
    assert.equal(state.subtotalPaise(), 0);
  });

  test("adds a product to cart and computes correct subtotal in integer paise", () => {
    const store = useCartStore.getState();
    store.addItem(mockOriginalProduct, 1);

    const updated = useCartStore.getState();
    assert.equal(updated.items.length, 1);
    assert.equal(updated.totalItems(), 1);
    assert.equal(updated.subtotalPaise(), 450000); // 4500.00 INR in paise
    assert.equal(updated.items[0].product.id, "prod-original-1");
  });

  test("prevents overselling 1-of-1 original artwork (clamps qty to available stock = 1)", () => {
    const store = useCartStore.getState();
    store.addItem(mockOriginalProduct, 1);
    // Attempt to add the 1-of-1 original again
    store.addItem(mockOriginalProduct, 1);

    const updated = useCartStore.getState();
    assert.equal(updated.items.length, 1);
    assert.equal(updated.items[0].qty, 1, "Stock limit of 1 must be strictly enforced");
    assert.equal(updated.totalItems(), 1);
    assert.equal(updated.subtotalPaise(), 450000);
  });

  test("allows multiple quantities up to stock for multi-inventory products", () => {
    const store = useCartStore.getState();
    store.addItem(mockMultiStockProduct, 2);
    store.addItem(mockMultiStockProduct, 2);

    const updated = useCartStore.getState();
    assert.equal(updated.items.length, 1);
    assert.equal(updated.items[0].qty, 4);
    assert.equal(updated.totalItems(), 4);
    assert.equal(updated.subtotalPaise(), 480000); // 120000 * 4 paise
  });

  test("updates item quantity and removes item when qty set to 0", () => {
    const store = useCartStore.getState();
    store.addItem(mockMultiStockProduct, 3);
    assert.equal(useCartStore.getState().totalItems(), 3);

    store.updateQty("prod-print-2", 2);
    assert.equal(useCartStore.getState().items[0].qty, 2);

    store.updateQty("prod-print-2", 0);
    assert.equal(useCartStore.getState().items.length, 0);
    assert.equal(useCartStore.getState().totalItems(), 0);
  });

  test("removes item by productId", () => {
    const store = useCartStore.getState();
    store.addItem(mockOriginalProduct, 1);
    store.addItem(mockMultiStockProduct, 2);
    assert.equal(useCartStore.getState().items.length, 2);

    store.removeItem("prod-original-1");
    const updated = useCartStore.getState();
    assert.equal(updated.items.length, 1);
    assert.equal(updated.items[0].product.id, "prod-print-2");
    assert.equal(updated.subtotalPaise(), 240000);
  });

  test("clearCart resets state completely", () => {
    const store = useCartStore.getState();
    store.addItem(mockOriginalProduct, 1);
    store.addItem(mockMultiStockProduct, 2);
    assert.equal(useCartStore.getState().items.length, 2);

    store.clearCart();
    const updated = useCartStore.getState();
    assert.equal(updated.items.length, 0);
    assert.equal(updated.totalItems(), 0);
    assert.equal(updated.subtotalPaise(), 0);
  });
});
