"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { openCartDrawer } from "@/components/store/cart-events";
import { ShoppingCart } from "@/components/store/icons";
import { formatBdt } from "@/lib/money";
import { addToCartAction } from "@/modules/sales/actions";

export interface StoreProductCardData {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  brandName?: string | null;
  basePrice: number;
  salePrice?: number | null;
  imageUrl?: string | null;
  defaultVariantId?: string | null;
  totalStock?: number;
  avgRating?: number;
  reviewCount?: number;
  badge?: string | null;
}

function toBnDigits(value: string | number): string {
  const bn = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(value).replace(/\d/g, (d) => bn[Number(d)] ?? d);
}

export function StoreProductCard({ product }: { product: StoreProductCardData }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  const displayPrice = product.salePrice ?? product.basePrice;
  const hasDiscount =
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < product.basePrice;
  const isOutOfStock =
    typeof product.totalStock === "number" && product.totalStock <= 0;
  const ratingVal =
    typeof product.avgRating === "number" && product.avgRating > 0
      ? Number(product.avgRating.toFixed(1))
      : 5.0;
  const fullStars = Math.max(1, Math.min(5, Math.round(ratingVal)));
  const starsText = "★".repeat(fullStars) + "☆".repeat(5 - fullStars);
  const reviewCount = product.reviewCount ?? 0;
  const cleanDesc = product.description
    ? product.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    : "";

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!product.defaultVariantId) {
      router.push(`/products/${product.slug}`);
      return;
    }
    setAdding(true);
    const res = await addToCartAction({
      variantId: product.defaultVariantId,
      qty: 1,
    });
    setAdding(false);
    if (res.ok) {
      openCartDrawer();
      router.refresh();
    } else {
      router.push(`/products/${product.slug}`);
    }
  }

  return (
    <div className="product-card group bg-white rounded-default border border-brand-border/20 p-4 shadow-card-sm hover:shadow-card-md hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between font-sans">
      <Link href={`/products/${product.slug}`} className="block cursor-pointer">
        <div className="relative bg-gray-50 rounded-default h-48 flex items-center justify-center overflow-hidden mb-3.5">
          <span className="absolute top-2.5 left-2.5 bg-[#e08035] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-pill z-10 shadow-card-sm">
            {product.badge || (hasDiscount ? "স্পেশাল ছাড়" : "১০০% খাঁটি")}
          </span>
          <Image
            src={product.imageUrl || "/banners/organic-food-1.jpg"}
            alt={product.name}
            width={240}
            height={240}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <div className="flex items-center gap-1 text-[#E8B65D] text-xs mb-1">
          <span>{starsText}</span>
          <span className="text-brand-muted ml-1">
            ({toBnDigits(ratingVal.toFixed(1))}
            {reviewCount > 0 ? ` / ${toBnDigits(reviewCount)}` : ""})
          </span>
        </div>

        <h3 className="text-sm sm:text-base font-semibold text-brand-text group-hover:text-brand-green transition-colors leading-snug line-clamp-1">
          {product.name}
        </h3>
        <p className="text-[11px] sm:text-xs text-brand-muted mt-1 leading-relaxed line-clamp-2">
          {cleanDesc || product.brandName || "খাঁটি ও মানসম্মত পণ্য"}
        </p>
      </Link>

      <div className="mt-3 sm:mt-4 pt-3 border-t border-brand-border/15">
        <div className="flex items-baseline justify-between mb-2.5 sm:mb-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-semibold text-brand-green">
              {formatBdt(displayPrice)}
            </span>
            {hasDiscount && (
              <span className="text-sm xs:text-base text-slate-400 line-through">
                {formatBdt(product.basePrice)}
              </span>
            )}
          </div>
          <span
            className={`text-[10px] sm:text-xs font-semibold px-1.5 sm:px-2 py-0.5 rounded ${
              isOutOfStock
                ? "text-red-600 bg-red-50"
                : "text-brand-green bg-brand-green/10"
            }`}
          >
            {isOutOfStock ? "স্টক শেষ" : "ইন স্টক"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={adding || isOutOfStock}
          className="w-full bg-[#5F9118] hover:bg-[#487D12] active:scale-[0.99] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-[11px] sm:text-xs md:text-sm font-semibold py-2 sm:py-2.5 px-2.5 sm:px-3 rounded-md transition-all shadow-xs hover:shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>
            {isOutOfStock
              ? "স্টক নেই"
              : adding
                ? "যোগ হচ্ছে..."
                : "ব্যাগে যোগ করুন"}
          </span>
        </button>
      </div>
    </div>
  );
}
