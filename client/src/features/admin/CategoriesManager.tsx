import React, { useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { useAdminCategories, useCreateCategory, useDeleteCategory } from "./api";

export const CategoriesManager: React.FC = () => {
  const { data: categories, isLoading } = useAdminCategories();
  const createCategory = useCreateCategory();
  const deleteCategory = useDeleteCategory();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    createCategory.mutate(
      { name: name.trim(), slug: slug.trim(), sortOrder: categories?.length || 0 },
      { onSuccess: () => { setName(""); setSlug(""); } }
    );
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-2 p-4 rounded-2xl border border-border bg-white">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
          }}
          placeholder="Category name (e.g. Sketches)"
          className="flex-1 px-3 py-2 rounded-lg border border-border text-sm"
        />
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="slug"
          className="sm:w-40 px-3 py-2 rounded-lg border border-border text-sm"
        />
        <button
          type="submit"
          disabled={createCategory.isPending}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-pink-deep text-white text-sm font-medium disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>

      {createCategory.isError && (
        <p className="text-xs text-danger">{(createCategory.error as Error).message}</p>
      )}

      {isLoading ? (
        <p className="text-sm text-muted">Loading categories...</p>
      ) : (
        <div className="divide-y divide-border rounded-2xl border border-border bg-white">
          {categories?.length === 0 && <p className="p-4 text-sm text-muted">No categories yet.</p>}
          {categories?.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-3">
              <div>
                <p className="text-sm font-medium text-text">{c.name}</p>
                <p className="text-xs text-muted">/{c.slug}</p>
              </div>
              <button
                onClick={() => deleteCategory.mutate(c.id)}
                className="p-2 text-muted hover:text-danger rounded-lg hover:bg-surface"
                aria-label={`Delete ${c.name}`}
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
