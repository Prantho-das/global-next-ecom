"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";

import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  deleteCategoryAction,
  reorderCategoriesAction,
  upsertCategoryAction,
} from "@/modules/catalog/actions";
import { slugify } from "@/modules/catalog/service";
import type { CategoryNode } from "@/modules/catalog/types";

export interface CategoriesManagerProps {
  initialCategories: readonly CategoryNode[];
}

export function CategoriesManager({
  initialCategories,
}: CategoriesManagerProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<CategoryNode[]>([...initialCategories]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [parentId, setParentId] = useState<string>("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setItems([...initialCategories]);
  }, [initialCategories]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setSlugTouched(false);
    setStatus("active");
    setParentId("");
    setImageUrl("");
    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }

  function startEdit(cat: CategoryNode) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setStatus(cat.status === "inactive" ? "inactive" : "active");
    setParentId(cat.parentId ?? "");
    setImageUrl(cat.imageUrl ?? "");
    setError(null);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file === undefined) {
      return;
    }
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || data.url === undefined) {
        setError(data.error ?? "Failed to upload category image");
        return;
      }
      setImageUrl(data.url);
    } catch {
      setError("Network error while uploading image");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const editingItem =
      editingId !== null ? items.find((c) => c.id === editingId) : undefined;
    const normalizedImageUrl = imageUrl.trim() || null;
    const res = await upsertCategoryAction({
      id: editingId ?? undefined,
      name,
      slug: slug.trim() || undefined,
      status,
      imageUrl: normalizedImageUrl,
      parentId: parentId === "" ? null : parentId,
      position: editingItem ? editingItem.position : items.length,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    const effSlug = slug.trim() || slugify(name);
    const parentNode = items.find((c) => c.id === parentId);
    const nextPath = parentNode ? `${parentNode.path}/${effSlug}` : effSlug;
    const nextDepth = parentNode ? parentNode.depth + 1 : 0;
    if (editingId !== null) {
      setItems((prev) =>
        prev.map((c) =>
          c.id === editingId
            ? {
                ...c,
                parentId: parentId === "" ? null : parentId,
                name,
                slug: effSlug,
                status,
                imageUrl: normalizedImageUrl,
                path: nextPath,
                depth: nextDepth,
              }
            : c,
        ),
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          id: res.data.id,
          parentId: parentId === "" ? null : parentId,
          name,
          slug: effSlug,
          status,
          imageUrl: normalizedImageUrl,
          path: nextPath,
          depth: nextDepth,
          position: prev.length,
          seo: null,
        },
      ]);
    }
    resetForm();
    router.refresh();
  }

  async function handleToggleStatus(cat: CategoryNode) {
    const nextStatus = cat.status === "active" ? "inactive" : "active";
    const res = await upsertCategoryAction({
      id: cat.id,
      parentId: cat.parentId,
      name: cat.name,
      slug: cat.slug,
      status: nextStatus,
      imageUrl: cat.imageUrl,
      position: cat.position,
    });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setItems((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, status: nextStatus } : c)),
    );
    router.refresh();
  }

  async function handleDelete(cat: CategoryNode) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) {
      return;
    }
    setError(null);
    const res = await deleteCategoryAction({ id: cat.id });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    if (editingId === cat.id) {
      resetForm();
    }
    setItems((prev) =>
      prev
        .filter((c) => c.id !== cat.id)
        .map((c) =>
          c.parentId === cat.id ? { ...c, parentId: null, depth: 0 } : c,
        ),
    );
    router.refresh();
  }

  function handleDragStart(id: string) {
    setDraggedId(id);
  }

  async function handleDrop(
    event: DragEvent<HTMLLIElement>,
    targetId: string,
  ) {
    event.preventDefault();
    if (draggedId === null || draggedId === targetId) {
      return;
    }
    const next = [...items];
    const fromIdx = next.findIndex((c) => c.id === draggedId);
    const toIdx = next.findIndex((c) => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      return;
    }
    const [moved] = next.splice(fromIdx, 1);
    if (moved === undefined) {
      return;
    }
    next.splice(toIdx, 0, moved);
    setItems(next);
    setDraggedId(null);

    const res = await reorderCategoriesAction({
      items: next.map((cat, idx) => ({
        id: cat.id,
        parentId: cat.parentId,
        position: idx,
      })),
    });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5">
        <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 m-0">
              {editingId !== null ? "Edit Category" : "Add Category"}
            </h3>
            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
            )}
          </div>
          {error !== null && (
            <div
              role="alert"
              className="p-3 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
            >
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="cat-name"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Category Name
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugTouched) {
                    setSlug(slugify(val));
                  }
                }}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="cat-slug"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Category Slug
              </label>
              <input
                id="cat-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="auto-generated-from-name"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="cat-status"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Status
              </label>
              <SearchableSelect
                id="cat-status"
                value={status}
                onChange={(val) => setStatus(val as "active" | "inactive")}
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />
            </div>
            <div>
              <label
                htmlFor="cat-parent"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Parent Category
              </label>
              <SearchableSelect
                id="cat-parent"
                value={parentId}
                onChange={setParentId}
                options={[
                  { value: "", label: "None (Root)" },
                  ...items
                    .filter((cat) => cat.id !== editingId)
                    .map((cat) => ({
                      value: cat.id,
                      label: `${"— ".repeat(cat.depth)}${cat.name}`,
                    })),
                ]}
              />
            </div>
            <div>
              <label
                htmlFor="cat-image"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Category Image (Upload or URL)
              </label>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={handleImageUpload}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  {uploading ? "Uploading..." : "Upload Image"}
                </button>
                <input
                  id="cat-image"
                  type="text"
                  placeholder="or paste URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                />
              </div>
              {imageUrl.trim() !== "" && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={imageUrl}
                    alt="Category preview"
                    className="h-10 w-10 object-cover rounded border border-slate-200 bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm rounded shadow-sm transition"
            >
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Update Category"
                  : "Create Category"}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="bg-white border border-slate-200/80 rounded shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200/80">
            <h3 className="text-base font-bold text-slate-900 m-0">
              Category Tree ({items.length})
            </h3>
            <p className="text-xs text-slate-500 m-0">
              Drag &amp; drop items to reorder hierarchy; click status to toggle
            </p>
          </div>
          {items.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">
              No categories created yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 m-0 p-0 list-none">
              {items.map((cat) => (
                <li
                  key={cat.id}
                  draggable
                  onDragStart={() => handleDragStart(cat.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, cat.id)}
                  style={{ paddingLeft: `${16 + cat.depth * 20}px` }}
                  className="py-2.5 pr-4 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-grab transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <i className="ti ti-grip-vertical text-slate-400 shrink-0" />
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="h-7 w-7 rounded object-cover border border-slate-200 bg-slate-50 shrink-0"
                      />
                    ) : null}
                    <span className="font-semibold text-slate-900 truncate">
                      {cat.name}
                    </span>
                    <span className="text-xs font-mono text-slate-400 truncate">
                      /{cat.slug}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="px-2 py-0.5 rounded text-xs font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="px-2 py-0.5 rounded text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(cat)}
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold border shrink-0 cursor-pointer ${
                        cat.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {cat.status}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
