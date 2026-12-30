"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { openCartDrawer } from "@/components/store/cart-events";
import {
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from "@/components/store/icons";
import { formatBdt } from "@/lib/money";
import {
  addToCartAction,
  placeCodOrderAction,
} from "@/modules/sales/actions";
import {
  computeFlatUnitPrice,
  DEFAULT_FLAT_SHIPPING_POISHA,
} from "@/modules/sales/service";
import type { ShippingLocationRule } from "@/modules/settings/queries";

export interface PdpVariant {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  optionValues: Record<string, string>;
  imageId?: string | null;
  isDefault: boolean;
}

export interface PdpImage {
  id: string;
  url: string;
  alt: string;
}

export interface PdpClientProps {
  productName: string;
  brandName?: string | null;
  description: string;
  images: readonly PdpImage[];
  variants: readonly PdpVariant[];
  salePrice: number | null;
  directCheckoutEnabled?: boolean;
  shippingMode?: "simple" | "advanced";
  insideDhakaFee?: number;
  outsideDhakaFee?: number;
  defaultCountry?: string;
  shippingLocations?: readonly ShippingLocationRule[];
}

export function PdpClient({
  productName,
  brandName,
  description,
  images,
  variants,
  salePrice,
  directCheckoutEnabled = false,
  shippingMode = "simple",
  insideDhakaFee = 60,
  outsideDhakaFee = 120,
  defaultCountry = "Bangladesh",
  shippingLocations = [],
}: PdpClientProps) {
  const router = useRouter();
  const defaultVariant =
    variants.find((v) => v.isDefault) ?? variants[0] ?? null;
  const [selectedId, setSelectedId] = useState<string>(
    defaultVariant?.id ?? "",
  );
  const [activeImageId, setActiveImageId] = useState<string>(
    defaultVariant?.imageId ?? images[0]?.id ?? "",
  );
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const countries = Array.from(
    new Set(
      shippingLocations.length > 0
        ? shippingLocations.map((l) => l.country)
        : ["Bangladesh"],
    ),
  );
  const initCountry = countries.includes(defaultCountry)
    ? defaultCountry
    : (countries[0] ?? "Bangladesh");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [simpleZone, setSimpleZone] = useState<"inside" | "outside">("inside");
  const [country, setCountry] = useState(initCountry);
  const initState =
    shippingLocations.find((l) => l.country === initCountry)?.state ?? "Dhaka";
  const [division, setDivision] = useState(initState);
  const initArea =
    shippingLocations.find(
      (l) => l.country === initCountry && l.state === initState,
    )?.area ?? "Dhaka";
  const [district, setDistrict] = useState(initArea);
  const [addressLine, setAddressLine] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [liveMap, setLiveMap] = useState<
    Record<
      string,
      { price: number; compareAtPrice: number | null; stock: number; salePrice: number | null }
    >
  >({});

  const baseSelected = variants.find((v) => v.id === selectedId) ?? defaultVariant;
  const liveOverride = baseSelected !== null ? liveMap[baseSelected.id] : undefined;
  const selected =
    baseSelected !== null && liveOverride !== undefined
      ? {
          ...baseSelected,
          price: liveOverride.price,
          compareAtPrice: liveOverride.compareAtPrice,
          stock: liveOverride.stock,
        }
      : baseSelected;
  const activeSalePrice = liveOverride !== undefined ? liveOverride.salePrice : salePrice;

  useEffect(() => {
    if (selected?.imageId) {
      setActiveImageId(selected.imageId);
    }
  }, [selected?.id, selected?.imageId]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    fetch(`/api/store/variant/${encodeURIComponent(selectedId)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            id?: string;
            price?: number;
            compareAtPrice?: number | null;
            stock?: number;
            salePrice?: number | null;
          } | null,
        ) => {
          if (cancelled || data === null || typeof data.price !== "number" || typeof data.stock !== "number") {
            return;
          }
          const vId = selectedId;
          const nextPrice = data.price;
          const nextCompare = data.compareAtPrice ?? null;
          const nextStock = data.stock;
          const nextSale = data.salePrice ?? null;
          setLiveMap((prev) => ({
            ...prev,
            [vId]: {
              price: nextPrice,
              compareAtPrice: nextCompare,
              stock: nextStock,
              salePrice: nextSale,
            },
          }));
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const activeImage =
    images.find((im) => im.id === activeImageId) ?? images[0] ?? null;

  if (selected === null) {
    return (
      <div className="p-8 text-center text-red-500 font-bold bg-white rounded-2xl border border-red-200">
        পণ্যটি বর্তমানে অনুপলব্ধ।
      </div>
    );
  }

  const effectivePrice = computeFlatUnitPrice(selected.price, activeSalePrice);
  const outOfStock = selected.stock <= 0;

  const statesForCountry = Array.from(
    new Set(
      shippingLocations
        .filter((l) => l.country === country)
        .map((l) => l.state),
    ),
  );
  const areasForState = Array.from(
    new Set(
      shippingLocations
        .filter((l) => l.country === country && l.state === division)
        .map((l) => l.area),
    ),
  );
  const matchedRule = shippingLocations.find(
    (l) =>
      l.country === country && l.state === division && l.area === district,
  );
  const shippingFeePoisha =
    shippingMode === "simple"
      ? (simpleZone === "inside" ? insideDhakaFee : outsideDhakaFee) * 100
      : matchedRule !== undefined
        ? Math.round(matchedRule.cost * 100)
        : (country === "Bangladesh" && district === "Dhaka"
            ? insideDhakaFee
            : outsideDhakaFee) * 100 || DEFAULT_FLAT_SHIPPING_POISHA;

  async function handleDirectCheckout(e: FormEvent) {
    e.preventDefault();
    if (selected === null || outOfStock) return;
    setOrderError(null);
    setOrderLoading(true);
    const cartRes = await addToCartAction({ variantId: selected.id, qty });
    if (!cartRes.ok) {
      setOrderLoading(false);
      setOrderError(cartRes.message);
      return;
    }
    const effCountry = shippingMode === "simple" ? "Bangladesh" : country;
    const effDivision =
      shippingMode === "simple"
        ? simpleZone === "inside"
          ? "Dhaka"
          : "Outside Dhaka"
        : division;
    const effDistrict =
      shippingMode === "simple"
        ? simpleZone === "inside"
          ? "Dhaka"
          : "Outside Dhaka"
        : district;
    const orderRes = await placeCodOrderAction({
      phone: custPhone,
      name: custName,
      country: effCountry,
      division: effDivision,
      district: effDistrict,
      thana: effDistrict,
      line: addressLine,
      note: orderNote.trim() || undefined,
      idempotencyKey,
    });
    setOrderLoading(false);
    if (!orderRes.ok) {
      setOrderError(orderRes.message);
      return;
    }
    router.push(
      `/order-success/${encodeURIComponent(orderRes.data.orderNumber)}`,
    );
  }

  async function handleAdd(isBuyNow = false) {
    if (selected === null) return;
    setLoading(true);
    setFeedback(null);
    const res = await addToCartAction({ variantId: selected.id, qty });
    setLoading(false);
    if (!res.ok) {
      setFeedback(res.message);
      return;
    }
    if (isBuyNow) {
      router.push("/checkout");
    } else {
      setFeedback("ব্যাগে সফলভাবে যোগ করা হয়েছে!");
      openCartDrawer();
      router.refresh();
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-6 font-sans">
      <div className="lg:col-span-6 space-y-4">
        <div className="bg-white rounded-lg border border-slate-200/80 p-4 sm:p-4 shadow-xs">
          <div className="relative rounded-lg overflow-hidden bg-slate-50 flex items-center justify-center min-h-[320px] max-h-[460px] border border-slate-100">
            <span className="absolute top-3 left-3 bg-[#5F9118] text-white text-xs font-bold px-3 py-1 rounded-full z-10 shadow-xs">
              ১০০% অর্গানিক ও খাঁটি
            </span>
            {activeImage === null ? (
              <p className="text-slate-400">কোন ছবি নেই</p>
            ) : (
              <Image
                src={activeImage.url}
                alt={activeImage.alt || productName}
                width={700}
                height={700}
                priority
                className="w-full h-full max-h-[440px] object-contain"
              />
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 mt-4 overflow-x-auto pb-1 scrollbar-none">
              {images.map((img) => {
                const isActive = img.id === activeImageId;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageId(img.id)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all p-1 bg-white shrink-0 ${
                      isActive
                        ? "border-[#5F9118] shadow-sm scale-105"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || productName}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-6 space-y-5">
        <div className="bg-white rounded-lg border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div>
            <span className="text-xs font-bold text-[#5F9118] uppercase tracking-wider">
              {brandName || "BASA World Organic"}
            </span>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-slate-800 tracking-tight mt-1 leading-snug">
              {productName}
            </h1>
            <div className="flex items-center gap-2 mt-2 text-xs">
              <span className="text-[#E8B65D] font-semibold text-sm">★★★★★</span>
              <span className="text-slate-500 font-semibold">(৫.০ / ৪৮ রিভিউ)</span>
              <span>•</span>
              <span
                className={`font-semibold ${
                  outOfStock ? "text-red-500" : "text-[#5F9118]"
                }`}
              >
                {outOfStock ? "স্টক শেষ" : `ইন স্টক (${selected.stock} টি অবশিষ্ট)`}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 py-3 border-y border-slate-100">
            <span className="text-2xl sm:text-3xl font-semibold text-[#5F9118]">
              {formatBdt(effectivePrice)}
            </span>
            {selected.compareAtPrice !== null &&
              selected.compareAtPrice > effectivePrice && (
                <span className="text-lg text-slate-400 line-through">
                  {formatBdt(selected.compareAtPrice)}
                </span>
              )}
          </div>

          {variants.length > 1 && (
            <div className="space-y-1.5">
              <label
                htmlFor="pdp-variant"
                className="block text-xs sm:text-sm font-semibold text-slate-700"
              >
                প্যাকেজ / সাইজ নির্বাচন করুন
              </label>
              <select
                id="pdp-variant"
                value={selected.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#5F9118] bg-slate-50/50"
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {Object.values(v.optionValues).join(" / ") || v.sku} —{" "}
                    {formatBdt(computeFlatUnitPrice(v.price, salePrice))}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-xs sm:text-sm font-semibold text-slate-700">পরিমাণ:</span>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  className="w-8 h-8 flex items-center justify-center rounded-md bg-white hover:bg-slate-100 text-slate-700 shadow-2xs font-bold active:scale-95"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-semibold text-sm sm:text-base text-slate-800">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) => Math.min(selected.stock || 99, prev + 1))
                  }
                  className="w-8 h-8 flex items-center justify-center rounded-md bg-white hover:bg-slate-100 text-slate-700 shadow-2xs font-bold active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={outOfStock || loading}
                onClick={() => handleAdd(false)}
                className="w-full bg-[#5F9118] hover:bg-[#487D12] active:scale-[0.99] text-white py-3 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                <ShoppingCart className="w-4.5 h-4.5" />
                <span>ব্যাগে যোগ করুন</span>
              </button>

              <button
                type="button"
                disabled={outOfStock || loading}
                onClick={() => handleAdd(true)}
                className="w-full bg-[#0F3F0D] hover:bg-[#071f06] active:scale-[0.99] text-white py-3 px-4 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                <span>এখনই অর্ডার করুন</span>
              </button>
            </div>

            {feedback !== null && (
              <p
                role="status"
                className={`text-xs font-bold p-2.5 rounded-md text-center ${
                  feedback.includes("সফল")
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-600 border border-red-200"
                }`}
              >
                {feedback}
              </p>
            )}
          </div>

          {directCheckoutEnabled && !outOfStock && (
            <form
              onSubmit={handleDirectCheckout}
              className="bg-slate-50 rounded-2xl border border-[#5F9118]/30 p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-sm font-black text-[#0F3F0D]">
                  সরাসরি অর্ডার করুন (Cash on Delivery)
                </span>
                <span className="text-xs font-bold text-[#5F9118]">
                  মোট: {formatBdt(effectivePrice * qty + shippingFeePoisha)}
                </span>
              </div>

              {orderError !== null && (
                <div
                  role="alert"
                  className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs font-semibold text-red-600"
                >
                  {orderError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="আপনার নাম *"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#5F9118]"
                />
                <input
                  type="tel"
                  required
                  placeholder="মোবাইল নম্বর (01XXXXXXXXX) *"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#5F9118]"
                />
              </div>

              {shippingMode === "simple" ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimpleZone("inside")}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold transition ${
                      simpleZone === "inside"
                        ? "bg-[#5F9118]/10 border-[#5F9118] text-[#0F3F0D]"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    ঢাকার ভেতরে ({insideDhakaFee} ৳)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimpleZone("outside")}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold transition ${
                      simpleZone === "outside"
                        ? "bg-[#5F9118]/10 border-[#5F9118] text-[#0F3F0D]"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    ঢাকার বাইরে ({outsideDhakaFee} ৳)
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={country}
                    onChange={(e) => {
                      const c = e.target.value;
                      setCountry(c);
                      const s =
                        shippingLocations.find((l) => l.country === c)?.state ??
                        "";
                      setDivision(s);
                      const a =
                        shippingLocations.find(
                          (l) => l.country === c && l.state === s,
                        )?.area ?? "";
                      setDistrict(a);
                    }}
                    className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {countries.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={division}
                    onChange={(e) => {
                      const s = e.target.value;
                      setDivision(s);
                      const a =
                        shippingLocations.find(
                          (l) => l.country === country && l.state === s,
                        )?.area ?? "";
                      setDistrict(a);
                    }}
                    className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {statesForCountry.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {areasForState.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <input
                type="text"
                required
                placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা (বাসা, রোড, এলাকা) *"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#5F9118]"
              />

              <input
                type="text"
                placeholder="অতিরিক্ত নোট (ঐচ্ছিক)"
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#5F9118]"
              />

              <div className="text-[11px] text-slate-600 flex items-center justify-between pt-1">
                <span>
                  সাবটোটাল: {formatBdt(effectivePrice * qty)} + ডেলিভারি:{" "}
                  {formatBdt(shippingFeePoisha)}
                </span>
                <span className="font-black text-slate-900 text-xs">
                  সর্বমোট: {formatBdt(effectivePrice * qty + shippingFeePoisha)}
                </span>
              </div>

              <button
                type="submit"
                disabled={orderLoading}
                className="w-full bg-[#0F3F0D] hover:bg-[#071f06] text-white py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm shadow-sm transition disabled:opacity-50"
              >
                {orderLoading
                  ? "অর্ডার প্রসেস হচ্ছে..."
                  : "অর্ডার কনফার্ম করুন (Cash on Delivery)"}
              </button>
            </form>
          )}

          <div className="bg-[#F4FAF6] rounded-lg p-4 border border-[#5F9118]/20 space-y-2 mt-4 text-xs text-slate-700">
            <p className="flex items-center gap-2 font-semibold text-[#0F3F0D]">
              <Truck className="w-4 h-4 text-[#5F9118]" />
              <span>সারাদেশে দ্রুত ক্যাশ অন হোম ডেলিভারি সুবিধা</span>
            </p>
            <p className="flex items-center gap-2 font-semibold text-[#0F3F0D]">
              <ShieldCheck className="w-4 h-4 text-[#5F9118]" />
              <span>১০০% খাঁটি ও প্রাকৃতিক না হলে মূল্য ফেরত গ্যারান্টি</span>
            </p>
            <p className="flex items-center gap-2 font-semibold text-[#0F3F0D]">
              <Check className="w-4 h-4 text-[#5F9118]" />
              <span>পণ্য হাতে পেয়ে চেক করে সম্পূর্ণ মূল্য পরিশোধ করুন</span>
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="font-bold text-sm text-slate-800 mb-2">পণ্যের বিবরণ</h3>
            <div className="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-2">
              <p>{description}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
