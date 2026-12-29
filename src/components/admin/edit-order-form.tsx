"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";

import { SearchableSelect } from "@/components/ui/searchable-select";
import { formatBdt } from "@/lib/money";
import type { InventoryVariantRow } from "@/modules/catalog/queries";
import { updateAdminOrderAction } from "@/modules/order/actions";

export interface EditOrderItemInput {
  variantId: string;
  nameSnapshot: string;
  skuSnapshot: string;
  priceSnapshot: number;
  qty: number;
}

export interface EditOrderFormProps {
  orderId: string;
  initialCustomerName: string;
  initialCustomerPhone: string;
  initialDivision: string;
  initialDistrict: string;
  initialThana: string;
  initialLine: string;
  initialShippingFee: number;
  initialDiscountTotal: number;
  initialPaymentStatus: "pending" | "paid" | "failed" | "refunded";
  initialNote: string;
  initialItems: readonly EditOrderItemInput[];
  variants: readonly InventoryVariantRow[];
}

const INPUT_CLS =
  "w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition";
const LABEL_CLS = "block text-xs font-semibold text-slate-600 mb-1";

export function EditOrderForm({
  orderId,
  initialCustomerName,
  initialCustomerPhone,
  initialDivision,
  initialDistrict,
  initialThana,
  initialLine,
  initialShippingFee,
  initialDiscountTotal,
  initialPaymentStatus,
  initialNote,
  initialItems,
  variants,
}: EditOrderFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState(initialCustomerPhone);
  const [division, setDivision] = useState(initialDivision);
  const [district, setDistrict] = useState(initialDistrict);
  const [thana, setThana] = useState(initialThana);
  const [line, setLine] = useState(initialLine);
  const [shippingTaka, setShippingTaka] = useState(
    String(Math.round(initialShippingFee / 100)),
  );
  const [discountTaka, setDiscountTaka] = useState(
    String(Math.round(initialDiscountTotal / 100)),
  );
  const [paymentStatus, setPaymentStatus] = useState<
    "pending" | "paid" | "failed" | "refunded"
  >(initialPaymentStatus);
  const [note, setNote] = useState(initialNote);
  const [lines, setLines] = useState<EditOrderItemInput[]>([...initialItems]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const filteredVariants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return variants.slice(0, 20);
    return variants
      .filter((v) => {
        const opt = Object.values(v.optionValues).join(" ").toLowerCase();
        return (
          v.productName.toLowerCase().includes(q) ||
          v.sku.toLowerCase().includes(q) ||
          opt.includes(q)
        );
      })
      .slice(0, 25);
  }, [variants, searchQuery]);

  function addVariant(v: InventoryVariantRow) {
    setLines((prev) => {
      const existing = prev.find((l) => l.variantId === v.variantId);
      if (existing !== undefined) {
        return prev.map((l) =>
          l.variantId === v.variantId ? { ...l, qty: l.qty + 1 } : l,
        );
      }
      const optLabel = Object.values(v.optionValues).join(" / ");
      return [
        ...prev,
        {
          variantId: v.variantId,
          nameSnapshot: optLabel ? `${v.productName} (${optLabel})` : v.productName,
          skuSnapshot: v.sku,
          priceSnapshot: v.price,
          qty: 1,
        },
      ];
    });
    setSearchQuery("");
    setSearchOpen(false);
    setHighlightIdx(0);
  }

  function handleSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!searchOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      setSearchOpen(true);
      return;
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
      return;
    }
    if (filteredVariants.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((prev) => (prev + 1) % filteredVariants.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx(
        (prev) => (prev - 1 + filteredVariants.length) % filteredVariants.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredVariants[highlightIdx];
      if (target) {
        addVariant(target);
      }
    }
  }

  const subtotal = lines.reduce((sum, l) => sum + l.priceSnapshot * l.qty, 0);
  const shippingPoisha = Math.round(
    (Number.parseFloat(shippingTaka || "0") || 0) * 100,
  );
  const discountPoisha = Math.round(
    (Number.parseFloat(discountTaka || "0") || 0) * 100,
  );
  const total = Math.max(0, subtotal - discountPoisha + shippingPoisha);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (lines.length === 0) {
      setMsg({ ok: false, text: "Order must have at least one product." });
      return;
    }
    setSaving(true);
    setMsg(null);
    const res = await updateAdminOrderAction({
      orderId,
      customerName,
      customerPhone,
      division,
      district,
      thana,
      line,
      items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
      shippingFee: shippingPoisha,
      discountTotal: discountPoisha,
      paymentStatus,
      note: note.trim() || null,
    });
    setSaving(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.message });
      return;
    }
    setMsg({ ok: true, text: "Order updated successfully." });
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 m-0">
            Edit Order Details
          </h3>
          <p className="text-xs text-slate-500 m-0 mt-0.5">
            Update customer address, products, shipping fee, discount, or payment status
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-xs font-semibold transition"
        >
          {open ? "Close Editor" : "Edit Order"}
        </button>
      </div>

      {msg !== null && (
        <div
          role={msg.ok ? "status" : "alert"}
          className={`p-2.5 rounded border text-xs font-medium ${
            msg.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      {open && (
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLS}>Customer Name</label>
              <input
                type="text"
                required
                className={INPUT_CLS}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Phone</label>
              <input
                type="text"
                required
                className={INPUT_CLS}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Payment Status</label>
              <SearchableSelect
                value={paymentStatus}
                onChange={(val) =>
                  setPaymentStatus(
                    val as "pending" | "paid" | "failed" | "refunded",
                  )
                }
                options={[
                  { value: "pending", label: "Pending" },
                  { value: "paid", label: "Paid" },
                  { value: "failed", label: "Failed" },
                  { value: "refunded", label: "Refunded" },
                ]}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Division</label>
              <input
                type="text"
                required
                className={INPUT_CLS}
                value={division}
                onChange={(e) => setDivision(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>District</label>
              <input
                type="text"
                required
                className={INPUT_CLS}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Thana / Area</label>
              <input
                type="text"
                required
                className={INPUT_CLS}
                value={thana}
                onChange={(e) => setThana(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLS}>Address Line</label>
            <input
              type="text"
              required
              className={INPUT_CLS}
              value={line}
              onChange={(e) => setLine(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className={LABEL_CLS}>Add / Edit Products</label>
            <div
              ref={searchBoxRef}
              className="relative"
              onBlur={(e) => {
                if (!searchBoxRef.current?.contains(e.relatedTarget as Node | null)) {
                  setSearchOpen(false);
                }
              }}
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                  setHighlightIdx(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search product by name or SKU to add..."
                className="w-full h-[36px] pl-9 pr-3 bg-slate-50 border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              />
              {searchOpen && variants.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-md shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                  {filteredVariants.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">
                      No matching products found.
                    </div>
                  ) : (
                    filteredVariants.map((v, idx) => {
                      const opt = Object.values(v.optionValues).join(" / ");
                      const active = idx === highlightIdx;
                      return (
                        <button
                          key={v.variantId}
                          type="button"
                          onMouseEnter={() => setHighlightIdx(idx)}
                          onClick={() => addVariant(v)}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition ${
                            active ? "bg-indigo-50" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {v.productName}
                              {opt ? ` (${opt})` : ""}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              SKU: {v.sku} • Stock: {v.stock}
                            </div>
                          </div>
                          <span className="font-semibold text-indigo-600 shrink-0">
                            {formatBdt(v.price)} + Add
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Product</th>
                    <th className="py-2 px-3">Qty</th>
                    <th className="py-2 px-3">Total</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {lines.map((l) => (
                    <tr key={l.variantId}>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-slate-900">
                          {l.nameSnapshot}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {l.skuSnapshot} • {formatBdt(l.priceSnapshot)}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min={1}
                          value={l.qty}
                          onChange={(e) => {
                            const nextQty = Math.max(
                              1,
                              Number.parseInt(e.target.value || "1", 10) || 1,
                            );
                            setLines((prev) =>
                              prev.map((item) =>
                                item.variantId === l.variantId
                                  ? { ...item, qty: nextQty }
                                  : item,
                              ),
                            );
                          }}
                          className="w-16 px-2 py-1 border border-slate-200 rounded text-xs"
                        />
                      </td>
                      <td className="py-2 px-3 font-semibold">
                        {formatBdt(l.priceSnapshot * l.qty)}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setLines((prev) =>
                              prev.filter(
                                (item) => item.variantId !== l.variantId,
                              ),
                            )
                          }
                          className="text-rose-600 hover:underline font-semibold"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLS}>Shipping Fee (BDT)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className={INPUT_CLS}
                value={shippingTaka}
                onChange={(e) => setShippingTaka(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Discount (BDT)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                className={INPUT_CLS}
                value={discountTaka}
                onChange={(e) => setDiscountTaka(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Order Note</label>
              <input
                type="text"
                className={INPUT_CLS}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="text-xs text-slate-600 space-x-3">
              <span>Subtotal: <strong>{formatBdt(subtotal)}</strong></span>
              <span>New Total: <strong className="text-indigo-600">{formatBdt(total)}</strong></span>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded shadow-sm transition"
            >
              {saving ? "Saving..." : "Save Order Changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
