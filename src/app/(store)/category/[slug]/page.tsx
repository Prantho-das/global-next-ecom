import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Search } from "@/components/store/icons";
import { StoreProductCard } from "@/components/store/store-product-card";
import { getCategoriesTreeCached } from "@/modules/catalog/queries";
import { listStoreProductsCursor } from "@/modules/sales/queries";
import { getSiteSettings } from "@/modules/settings/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const [categories, settings] = await Promise.all([
    getCategoriesTreeCached(),
    getSiteSettings(),
  ]);
  const category = categories.find(
    (c) => c.slug === decodedSlug && c.status === "active",
  );
  if (!category) {
    return { title: `Category Not Found | ${settings.siteName}` };
  }
  return {
    title: `${category.name} | ${settings.siteName}`,
    description: `${category.name} — ${settings.tagline}`,
  };
}

export default async function StoreCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    sort?: string;
    cursor?: string;
  }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const decodedSlug = decodeURIComponent(slug);
  const sort =
    query.sort === "price_asc" || query.sort === "price_desc"
      ? query.sort
      : "newest";

  const categories = await getCategoriesTreeCached();
  const activeCategories = categories.filter((c) => c.status === "active");
  const category = activeCategories.find((c) => c.slug === decodedSlug);

  if (!category) {
    notFound();
  }

  const subcategories = activeCategories.filter(
    (c) => c.parentId === category.id,
  );
  const parentCategory =
    category.parentId !== null
      ? activeCategories.find((c) => c.id === category.parentId)
      : null;

  const page = await listStoreProductsCursor({
    cursor: query.cursor ?? null,
    categorySlug: category.slug,
    search: query.q,
    sort,
  });

  return (
    <div className="py-4 sm:py-6 font-sans space-y-6">
      <div className="text-xs text-slate-500 flex items-center gap-1.5 pb-2 border-b border-slate-100 flex-wrap">
        <Link href="/" className="hover:text-[#5F9118]">
          হোম
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-[#5F9118]">
          সকল পণ্য
        </Link>
        {parentCategory && (
          <>
            <span>/</span>
            <Link
              href={`/category/${encodeURIComponent(parentCategory.slug)}`}
              className="hover:text-[#5F9118]"
            >
              {parentCategory.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-slate-800 font-bold truncate">
          {category.name}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#5F9118] animate-pulse shrink-0" />
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-800 tracking-tight">
              {category.name}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            মোট {page.items.length} টি পণ্য প্রদর্শিত হচ্ছে
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto min-w-0 pb-1 scrollbar-none text-xs">
          <Link
            href="/products"
            className="px-3 py-1.5 rounded-full font-medium transition-all shrink-0 bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
          >
            সকল পণ্য
          </Link>
          {subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/category/${encodeURIComponent(sub.slug)}`}
              className="px-3 py-1.5 rounded-full font-medium transition-all shrink-0 bg-[#EBF7EF] text-[#5F9118] hover:bg-[#5F9118] hover:text-white border border-[#5F9118]/20"
            >
              {sub.name}
            </Link>
          ))}
        </div>
      </div>

      <form
        method="GET"
        className="bg-white rounded-lg border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3 items-center"
      >
        <div className="relative sm:col-span-2">
          <input
            id="cat-q"
            name="q"
            type="search"
            defaultValue={query.q ?? ""}
            placeholder={`${category.name}-এ পণ্য খুঁজুন...`}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#5F9118]"
          />
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
        </div>

        <div className="flex gap-2">
          <select
            id="cat-sort"
            name="sort"
            defaultValue={sort}
            className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-[#5F9118] bg-slate-50/50"
          >
            <option value="newest">নতুন পণ্য আগে</option>
            <option value="price_asc">মূল্য: কম থেকে বেশি</option>
            <option value="price_desc">মূল্য: বেশি থেকে কম</option>
          </select>
          <button
            type="submit"
            className="bg-[#5F9118] hover:bg-[#487D12] text-white px-4 py-2 rounded-lg text-xs font-semibold transition-all shadow-xs shrink-0"
          >
            ফিল্টার
          </button>
        </div>
      </form>

      {page.items.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center text-slate-500">
          <p className="font-bold text-base mb-1">
            এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি
          </p>
          <p className="text-xs text-slate-400">
            অনুগ্রহ করে অন্য ক্যাটাগরি বা সকল পণ্য ব্রাউজ করুন
          </p>
          <Link
            href="/products"
            className="mt-4 inline-block bg-[#5F9118] text-white text-xs font-semibold px-4 py-2 rounded-md"
          >
            সকল পণ্য দেখুন
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          {page.items.map((prod) => (
            <StoreProductCard key={prod.id} product={prod} />
          ))}
        </div>
      )}

      {page.nextCursor !== null && (
        <div className="text-center pt-6">
          <Link
            href={`/category/${encodeURIComponent(category.slug)}?${new URLSearchParams({
              ...(query.q ? { q: query.q } : {}),
              ...(query.sort ? { sort: query.sort } : {}),
              cursor: page.nextCursor,
            }).toString()}`}
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold px-6 py-2.5 rounded-xl text-xs shadow-xs transition-all"
          >
            আরো পণ্য লোড করুন
          </Link>
        </div>
      )}
    </div>
  );
}
