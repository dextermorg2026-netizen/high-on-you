import React, { useEffect, useRef, useState } from "react";
import { Plus, Eye, EyeOff, Pencil } from "lucide-react";
import { useAdminProducts, useAdminCategories, useCreateProduct, useUpdateProduct, useDeleteProduct } from "./api";
import { formatPaise } from "../../lib/format";
import { Product, ProductStatus } from "@art-store/shared";
import { DeleteButton } from "../../components/DeleteButton";
import { ProductImagesField } from "./ProductImagesField";
import { sizedImage } from "../../lib/images";
import { emptyForm, formToPayload, productToForm } from "./productForm";

export const ProductsManager: React.FC = () => {
  const { data: products, isLoading } = useAdminProducts();
  const { data: categories } = useAdminCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [photoMissing, setPhotoMissing] = useState(false);
  const save = editing ? updateProduct : createProduct;

  // The list can be long on a phone, so bring the form into view when editing starts.
  useEffect(() => {
    if (editing) formRef.current?.scrollIntoView({ block: "center" });
  }, [editing]);

  const openForm = (product: Product | null) => {
    createProduct.reset();
    updateProduct.reset();
    setEditing(product);
    setPhotoMissing(false);
    setForm(product ? productToForm(product, categories?.map((c) => c.id) ?? []) : emptyForm);
    setShowForm(true);
  };

  const closeForm = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = formToPayload(form, editing ?? undefined);
    setPhotoMissing(form.images.length === 0);
    if (!form.title || !form.categoryId || !payload.price || form.images.length === 0) return;

    if (editing) {
      updateProduct.mutate({ id: editing.id, patch: payload }, { onSuccess: closeForm });
    } else {
      createProduct.mutate({ ...payload, type: "ready" }, { onSuccess: closeForm });
    }
  };

  const toggleStatus = (id: string, current: ProductStatus) => {
    const next: ProductStatus = current === "published" ? "hidden" : "published";
    updateProduct.mutate({ id, patch: { status: next } });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg text-text">Artworks</h2>
        <button
          onClick={() => (showForm ? closeForm() : openForm(null))}
          className="touch-target inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-pink-deep text-white text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> {showForm ? "Close" : "Add Artwork"}
        </button>
      </div>

      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl border border-border bg-white space-y-3"
        >
          <h3 className="text-sm font-medium text-text">{editing ? `Edit "${editing.title}"` : "New artwork"}</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
            />
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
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
            className="w-full touch-target px-3 py-2 rounded-lg border border-border text-base"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              required
              type="number"
              min="1"
              step="1"
              placeholder="Price (INR)"
              value={form.priceInr}
              onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
            />
            <input
              type="number"
              min="0"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
            />
            <input
              placeholder="Medium"
              value={form.medium}
              onChange={(e) => setForm({ ...form, medium: e.target.value })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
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
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
            />
            <input
              type="number"
              placeholder="Height"
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
            />
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value as "cm" | "in" })}
              className="touch-target px-3 py-2 rounded-lg border border-border text-base"
            >
              <option value="cm">cm</option>
              <option value="in">in</option>
            </select>
          </div>

          <label className="flex items-center gap-3 text-sm text-text">
            Status
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
              className="flex-1 touch-target px-3 py-2 rounded-lg border border-border text-base"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="hidden">Hidden</option>
              <option value="sold">Sold</option>
            </select>
          </label>

          <ProductImagesField
            images={form.images}
            onChange={(update) => setForm((f) => ({ ...f, images: update(f.images) }))}
          />
          {photoMissing && <p className="text-xs text-danger">Add at least one photo.</p>}

          {save.isError && <p className="text-xs text-danger">{(save.error as Error).message}</p>}

          <button
            type="submit"
            disabled={save.isPending}
            className="w-full py-2.5 rounded-lg bg-pink-deep text-white text-sm font-medium disabled:opacity-50"
          >
            {save.isPending ? "Saving..." : editing ? "Save Changes" : "Add Artwork"}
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
              <img src={sizedImage(p.images[0]?.url ?? "", 200)} alt={p.images[0]?.alt} className="w-12 h-12 rounded-lg object-cover bg-surface" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text truncate">{p.title}</p>
                <p className="text-xs text-muted">{formatPaise(p.price)} • Stock {p.stock} • {p.status}</p>
              </div>
              <button
                onClick={() => openForm(p)}
                className="touch-target inline-flex items-center justify-center text-muted hover:text-text rounded-lg hover:bg-surface"
                aria-label={`Edit ${p.title}`}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => toggleStatus(p.id, p.status)}
                className="touch-target inline-flex items-center justify-center text-muted hover:text-text rounded-lg hover:bg-surface"
                aria-label="Toggle published status"
              >
                {p.status === "published" ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <DeleteButton
                name={p.title}
                busy={deleteProduct.isPending}
                onDelete={() => deleteProduct.mutate(p.id)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
