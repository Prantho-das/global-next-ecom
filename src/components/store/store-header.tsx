"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

import { openCartDrawer } from "@/components/store/cart-events";
import type { StoreMenuItem } from "@/modules/settings/queries";
import {
  ChevronDown,
  Heart,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  Truck,
  X,
} from "@/components/store/icons";

export interface StoreHeaderCategory {
  id: string;
  name: string;
  slug: string;
}

export interface StoreHeaderProps {
  siteName?: string;
  tagline?: string;
  supportPhone?: string;
  logoUrl?: string;
  announcement?: string;
  searchPlaceholder?: string;
  cartCount: number;
  categories: readonly StoreHeaderCategory[];
  mainMenu?: readonly StoreMenuItem[];
}

export function StoreHeader({
  siteName = "BD Shop",
  tagline = "Quality products delivered across Bangladesh",
  supportPhone = "01700000000",
  logoUrl = "",
  announcement,
  searchPlaceholder = "খাঁটি মধু, সরিষার তেল, ঘি, বাদাম খুঁজুন...",
  cartCount,
  categories,
  mainMenu = [],
}: StoreHeaderProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const hasLogo = logoUrl.trim() !== "";

  function handleToggleDesktopSidebar() {
    const next = !desktopSidebarOpen;
    setDesktopSidebarOpen(next);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("toggle-desktop-sidebar", { detail: { open: next } }),
      );
    }
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query !== "") {
      router.push(`/products?q=${encodeURIComponent(query)}`);
      setMobileSearchOpen(false);
    }
  }

  return (
    <>
      <aside className="bg-brand-surface text-brand-text py-1.5 px-3 sm:px-4 lg:px-6 text-xs font-medium border-b border-brand-gold/40 z-50 relative w-full">
        <div className="w-full flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-brand-green animate-pulse" />
            <span className="truncate">
              {announcement ||
                "সারাদেশে ক্যাশ অন ডেলিভারি | ১০০% প্রাকৃতিক খাঁটি খাদ্য গ্যারান্টি"}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-xs font-semibold shrink-0">
            <Link
              href="/track"
              className="hover:text-brand-green flex items-center gap-1 transition-colors"
            >
              <Truck className="w-3.5 h-3.5 text-brand-green" />
              <span>অর্ডার ট্র্যাক</span>
            </Link>
            <span>•</span>
            <Link
              href="/products"
              className="hover:text-brand-green flex items-center gap-1 transition-colors"
            >
              <span>সকল পণ্য</span>
            </Link>
            <span>•</span>
            <span>হটলাইন: {supportPhone}</span>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-xs w-full">
        <div className="w-full px-3 sm:px-4 lg:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              className="flex items-center gap-2 sm:gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green rounded-default p-1"
            >
              {hasLogo ? (
                <Image
                  src={logoUrl}
                  alt={siteName}
                  width={160}
                  height={44}
                  className="h-9 sm:h-11 w-auto max-w-[180px] object-contain group-hover:scale-105 transition-transform duration-200"
                  priority
                />
              ) : (
                <div>
                  <span className="block text-lg sm:text-xl font-black tracking-tight text-brand-text group-hover:text-brand-green transition-colors leading-none font-serif">
                    {siteName}
                  </span>
                  <span className="block text-[9px] sm:text-[10px] font-semibold text-brand-muted tracking-wider uppercase mt-0.5 line-clamp-1 max-w-[160px] sm:max-w-none">
                    {tagline}
                  </span>
                </div>
              )}
            </Link>
          </div>

          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-xl mx-4"
          >
            <div className="relative w-full">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-10 pr-4 py-2 rounded-default border border-brand-border text-sm text-brand-text placeholder-brand-muted focus:outline-none focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 transition-all duration-150 shadow-inner"
              />
              <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-brand-muted pointer-events-none" />
            </div>
          </form>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 border border-slate-200 cursor-pointer active:scale-95 transition-all"
              aria-label="অনুসন্ধান খুলুন"
              title="অনুসন্ধান"
            >
              <Search className="w-5 h-5 text-slate-700" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("toggle-mobile-sidebar", {
                      detail: { open: true },
                    }),
                  );
                }
              }}
              className="p-2 rounded-xl text-brand-text hover:bg-slate-100 border border-slate-200 cursor-pointer active:scale-95 transition-all"
              aria-label="ক্যাটাগরি মেনু খুলুন"
              title="ক্যাটাগরি মেনু"
            >
              <Menu className="w-5 h-5 text-[#5F9118]" />
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2.5 sm:gap-3 shrink-0">
            <a
              href={`tel:${supportPhone}`}
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text border border-brand-border/40 hover:border-brand-green px-3.5 py-2 rounded-default hover:bg-brand-surface/20 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-brand-green" />
              অর্ডার সহায়তা
            </a>

            <Link
              href="/track"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-default border border-slate-200 hover:border-brand-green text-slate-700 hover:text-brand-green hover:bg-brand-green/5 transition-colors"
              title="অর্ডার ট্র্যাক করুন"
            >
              <Truck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </Link>

            <Link
              href="/products"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-default border border-slate-200 hover:border-brand-green text-slate-700 hover:text-red-500 hover:bg-red-50/50 transition-colors"
              title="সকল পণ্যসমূহ"
            >
              <Heart className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </Link>

            <button
              type="button"
              onClick={openCartDrawer}
              className="relative inline-flex items-center gap-2 bg-[#5F9118] hover:bg-[#487D12] active:bg-[#31620D] text-white font-semibold px-4 py-2 rounded-default shadow-card-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#5F9118] transition-all duration-200 text-sm cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">ব্যাগ</span>
              <span className="w-4.5 h-4.5 flex items-center justify-center rounded-full bg-[#E8B65D] text-[#0F2920] text-xs font-bold px-1">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="md:hidden px-3.5 pb-3 pt-1 border-t border-slate-100 bg-white">
            <form onSubmit={handleSearch} className="relative w-full">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-brand-text placeholder-slate-400 focus:outline-none focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 transition-all bg-slate-50"
              />
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
            </form>
          </div>
        )}

        <div className="hidden md:block bg-white border-t border-b border-slate-200 text-sm font-semibold text-slate-700 shadow-2xs">
          <div className="w-full pr-3 sm:pr-6 flex items-stretch justify-between">
            <button
              type="button"
              onClick={handleToggleDesktopSidebar}
              className="hidden xl:flex w-64 bg-[#5F9118] hover:bg-[#487D12] active:bg-[#31620D] text-white px-4 h-full min-h-[48px] items-center justify-between cursor-pointer shrink-0 font-bold transition-all select-none"
              aria-label="Toggle categories menu"
              title={
                desktopSidebarOpen
                  ? "ক্যাটাগরি মেনু বন্ধ করুন"
                  : "ক্যাটাগরি মেনু খুলুন"
              }
            >
              <div className="flex items-center gap-2.5">
                <Menu className="w-5 h-5 text-white" />
                <span className="text-[14px] font-bold tracking-wide">
                  সকল ক্যাটাগরি
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 ml-2 text-white/90 transition-transform duration-200 ${
                  desktopSidebarOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <nav className="flex items-center md:justify-center xl:justify-start gap-4 sm:gap-6 px-4 xl:px-0 xl:ml-6 flex-1 font-semibold text-sm tracking-wide text-slate-700 flex-wrap">
              {mainMenu.length > 0 ? (
                mainMenu.map((item) => (
                  <div key={item.id} className="relative group">
                    <Link
                      href={item.url}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                      className="hover:text-[#5F9118] transition-colors h-full min-h-[48px] inline-flex items-center gap-1.5 text-sm font-semibold shrink-0"
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#E8B65D] text-[#0F2920] leading-none">
                          {item.badge}
                        </span>
                      )}
                      {item.children.length > 0 && (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5F9118] transition-transform group-hover:rotate-180" />
                      )}
                    </Link>
                    {item.children.length > 0 && (
                      <div className="hidden group-hover:block absolute left-0 top-full pt-0.5 z-50 min-w-[200px]">
                        <div className="bg-white border border-slate-200 rounded-lg shadow-lg py-1.5">
                          {item.children.map((sub) => (
                            <div key={sub.id} className="relative group/sub">
                              <Link
                                href={sub.url}
                                target={sub.openInNewTab ? "_blank" : undefined}
                                rel={
                                  sub.openInNewTab
                                    ? "noopener noreferrer"
                                    : undefined
                                }
                                className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#5F9118] flex items-center justify-between gap-2"
                              >
                                <span>{sub.label}</span>
                                {sub.badge && (
                                  <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-100 text-amber-800">
                                    {sub.badge}
                                  </span>
                                )}
                              </Link>
                              {sub.children.length > 0 && (
                                <div className="pl-3 pb-1 space-y-0.5 border-l border-slate-100 ml-3">
                                  {sub.children.map((grand) => (
                                    <Link
                                      key={grand.id}
                                      href={grand.url}
                                      target={
                                        grand.openInNewTab
                                          ? "_blank"
                                          : undefined
                                      }
                                      rel={
                                        grand.openInNewTab
                                          ? "noopener noreferrer"
                                          : undefined
                                      }
                                      className="block px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-[#5F9118]"
                                    >
                                      {grand.label}
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <Link
                  href="/products"
                  className="hover:text-[#5F9118] transition-colors h-full min-h-[48px] flex items-center text-sm font-semibold shrink-0"
                >
                  সকল পণ্য
                </Link>
              )}
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${encodeURIComponent(cat.slug)}`}
                  className="hover:text-[#5F9118] transition-colors h-full min-h-[48px] flex items-center text-sm font-semibold shrink-0"
                >
                  {cat.name}
                </Link>
              ))}
              {mainMenu.length === 0 && (
                <Link
                  href="/track"
                  className="hover:text-[#5F9118] transition-colors h-full min-h-[48px] flex items-center text-[13px] font-semibold shrink-0"
                >
                  অর্ডার ট্র্যাকিং
                </Link>
              )}
            </nav>

            <div className="hidden lg:flex items-center gap-2 text-sm font-semibold text-[#0F2920] shrink-0">
              <Phone className="w-3.5 h-3.5 text-[#5F9118]" />
              <span>{supportPhone}</span>
            </div>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex md:hidden"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs bg-white h-full shadow-2xl p-5 flex flex-col z-10">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                {hasLogo ? (
                  <Image
                    src={logoUrl}
                    alt={siteName}
                    width={120}
                    height={32}
                    className="h-8 w-auto max-w-[140px] object-contain"
                  />
                ) : (
                  <span className="font-bold text-[#0F2920]">{siteName}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-2">
              {mainMenu.length > 0 ? (
                mainMenu.map((item) => (
                  <div key={item.id} className="space-y-1">
                    <Link
                      href={item.url}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg font-bold text-sm text-[#5F9118] bg-slate-50"
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#E8B65D] text-[#0F2920]">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                    {item.children.length > 0 && (
                      <div className="pl-4 space-y-1">
                        {item.children.map((sub) => (
                          <Link
                            key={sub.id}
                            href={sub.url}
                            target={sub.openInNewTab ? "_blank" : undefined}
                            rel={
                              sub.openInNewTab
                                ? "noopener noreferrer"
                                : undefined
                            }
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <Link
                  href="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg font-bold text-sm text-[#5F9118] bg-slate-50"
                >
                  সকল পণ্যসমূহ
                </Link>
              )}
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${encodeURIComponent(cat.slug)}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg font-medium text-sm text-slate-700 hover:bg-slate-50"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
