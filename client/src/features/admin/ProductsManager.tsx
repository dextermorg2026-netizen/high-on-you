import React, { useState } from "react";
import { Trash2, Plus, Eye, EyeOff } from "lucide-react";
import { useAdminProducts, useAdminCategories, useCreateProduct, useUpdateProduct, useDeleteProduct } from "./api";
import { formatPaise } from "../../lib/format";
import { ProductStatus } from "@art-store/shared";

const emptyForm = {
  title: "",
  description: "",
  categoryId: "",
  priceInr: "",
  stock: "1",
  medium: "",
  width: "",
  height: "",
  unit: "cm" as "cm" | "in",
  framed: false,
  imageUrl: "",
  imageAlt: "",
};

export const ProductsManager: React.FC = () => {
  const { data: products, isLoading } = useAdminProducts();
  const { data: categories } = useAdminCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const priceInt = Math.round(parseFloat(form.priceInr) * 100);
    if (!form.title || !form.categoryId || !priceInt || !form.imageUrl) return;

    createProduct.mutate(
      {
        title: form.title,
        description: form.description || "Original artwork by Vybhavi.",
        categoryId: form.categoryId,
        type: "ready",
        price: priceInt,
        stock: parseInt(form.stock, 10) || 1,
        status: "published",
        medium: form.medium || "Mixed media",
        framed: form.framed,
        dimensions: {
          width: parseFloat(form.width) || 30,
          height: parseFloat(form.height) || 40,
          unit: form.unit,
        },
        images: [
          {
            url: form.imageUrl,
            publicId: `manual/${Date.now()}`,
            width: 800,
            height: 1000,
            alt: form.imageAlt || form.title,
          },
        ],
      },
      {
        onSuccess: () => {
          setForm(emptyForm);
          setShowForm(false);
        },
      }
    );
  };

  const toggleStatus = (id: string, current: ProductStatus) => {
    const next: ProductStatus = current === "published" ? "hidden" : "published";
    updateProduct.mutate({ id, patch: { status: next } });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg text-text">Artworks</h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-deep text-white text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> {showForm ? "Close" : "Add Artwork"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="p-4 rounded-2xl border border-border bg-white space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            >
              <option value="">Select category...</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              required
              type="number"
              step="0.01"
              placeholder="Price (INR)"
              value={form.priceInr}
              onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <input
              type="number"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <input
              placeholder="Medium"
              value={form.medium}
              onChange={(e) => setForm({ ...form, medium: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-text px-1">
              <input
                type="checkbox"
                checked={form.framed}
                onChange={(e) => setForm({ ...form, framed: e.target.checked })}
              />
              Framed
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              placeholder="Width"
              value={form.width}
              onChange={(e) => setForm({ ...form, width: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <input
              type="number"
              placeholder="Height"
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value as "cm" | "in" })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            >
              <option value="cm">cm</option>
              <option value="in">in</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Image URL (Cloudinary upload widget pending credentials)"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
            <input
              placeholder="Image alt text"
              value={form.imageAlt}
              onChange={(e) => setForm({ ...form, imageAlt: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border text-sm"
            />
          </div>

          {createProduct.isError && <p className="text-xs text-danger">{(createProduct.error as Error).message}</p>}

          <button
            type="submit"
            disabled={createProduct.isPending}
            className="w-full py-2.5 rounded-lg bg-pink-deep text-white text-sm font-medium disabled:opacity-50"
          >
            {createProduct.isPending ? "Publishing..." : "Publish Artwork"}
          </button>
        </form>
      )}

      {isLoading ? (
        <p className="text-sm text-muted">Loading artworks...</p>
      ) : (
        <div className="divide-y divide-border rounded-2xl border border-border bg-white">
          {products?.items.length === 0 && <p className="p-4 text-sm text-muted">No artworks yet.</p>}
          {products?.items.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3">
              <img src={p.images[0]?.url} alt={p.images[0]?.alt} className="w-12 h-12 rounded-lg object-cover bg-surface" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text truncate">{p.title}</p>
                <p className="text-xs text-muted">{formatPaise(p.price)} • Stock {p.stock} • {p.status}</p>
              </div>
              <button
                onClick={() => toggleStatus(p.id, p.status)}
                className="p-2 text-muted hover:text-text rounded-lg hover:bg-surface"
                aria-label="Toggle published status"
              >
                {p.status === "published" ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                onClick={() => deleteProduct.mutate(p.id)}
                className="p-2 text-muted hover:text-danger rounded-lg hover:bg-surface"
                aria-label={`Delete ${p.title}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
