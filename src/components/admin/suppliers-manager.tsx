"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  deleteSupplierAction,
  upsertSupplierAction,
} from "@/modules/catalog/actions";
import type { SupplierItem } from "@/modules/catalog/queries";

export interface SuppliersManagerProps {
  initialSuppliers: readonly SupplierItem[];
}

const INPUT_CLS =
  "w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition";
const LABEL_CLS = "block text-xs font-semibold text-slate-600 mb-1";

export function SuppliersManager({ initialSuppliers }: SuppliersManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState<SupplierItem[]>([...initialSuppliers]);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setItems([...initialSuppliers]);
  }, [initialSuppliers]);

  function resetForm() {
    setEditId(null);
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNote("");
    setStatus("active");
  }

  function startEdit(s: SupplierItem) {
    setEditId(s.id);
    setName(s.name);
    setPhone(s.phone ?? "");
    setEmail(s.email ?? "");
    setAddress(s.address ?? "");
    setNote(s.note ?? "");
    setStatus(s.status === "inactive" ? "inactive" : "active");
    setError(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await upsertSupplierAction({
      id: editId ?? undefined,
      name,
      phone: phone.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      note: note.trim() || null,
      status,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    const nextItem: SupplierItem = {
      id: res.data.id,
      name,
      phone: phone.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      note: note.trim() || null,
      status,
    };
    setItems((prev) =>
      editId !== null
        ? prev.map((it) => (it.id === editId ? nextItem : it))
        : [...prev, nextItem],
    );
    resetForm();
    router.refresh();
  }

  async function handleDelete(id: string) {
    setError(null);
    const res = await deleteSupplierAction({ id });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (editId === id) {
      resetForm();
    }
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5">
        <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 m-0">
              {editId ? "Edit Supplier" : "Create Supplier"}
            </h3>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Cancel edit
              </button>
            )}
          </div>

          {error !== null && (
            <div
              role="alert"
              className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className={LABEL_CLS}>Supplier Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Dhaka Organic Agro"
                className={INPUT_CLS}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Phone</label>
                <input
                  type="text"
                  placeholder="017..."
                  className={INPUT_CLS}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Email</label>
                <input
                  type="email"
                  placeholder="supplier@email.com"
                  className={INPUT_CLS}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLS}>Address</label>
              <input
                type="text"
                placeholder="Warehouse / Office address"
                className={INPUT_CLS}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Status</label>
                <select
                  className={INPUT_CLS}
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value === "inactive" ? "inactive" : "active")
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Note</label>
                <input
                  type="text"
                  placeholder="Optional note"
                  className={INPUT_CLS}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded shadow-sm transition"
            >
              {saving
                ? "Saving..."
                : editId
                  ? "Update Supplier"
                  : "Create Supplier"}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="bg-white border border-slate-200/80 rounded shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200/80 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 m-0">
              Suppliers ({items.length})
            </h3>
          </div>
          {items.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              No suppliers created yet. Add one on the left to use in Stock Purchase.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                  <tr>
                    <th className="py-2.5 px-4">Supplier</th>
                    <th className="py-2.5 px-4">Contact</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {items.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {s.name}
                        </div>
                        {s.address && (
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                            {s.address}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <div>{s.phone ?? "—"}</div>
                        {s.email && (
                          <div className="text-[11px] text-slate-400">
                            {s.email}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            s.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(s)}
                          className="text-indigo-600 hover:underline font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          className="text-rose-600 hover:underline font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
