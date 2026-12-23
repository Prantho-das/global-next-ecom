"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteProductAction } from "@/modules/catalog/actions";

export interface DeleteProductButtonProps {
  productId: string;
  productName: string;
  hasSales: boolean;
}

export function DeleteProductButton({
  productId,
  productName,
  hasSales,
}: DeleteProductButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (hasSales) return;
    if (!window.confirm(`Delete "${productName}"?`)) return;
    setBusy(true);
    const res = await deleteProductAction({ id: productId });
    setBusy(false);
    if (!res.ok) {
      window.alert(res.message);
      return;
    }
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={hasSales || busy}
      onClick={handleDelete}
      title={
        hasSales
          ? "Cannot delete: product has existing sales"
          : "Delete product"
      }
      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed text-rose-700 rounded text-xs font-semibold inline-flex items-center gap-1 transition"
    >
      <i className="ti ti-trash" />
      <span>{busy ? "..." : "Delete"}</span>
    </button>
  );
}
