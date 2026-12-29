import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { StoreCampaignBento } from "@/components/store/store-campaign-bento";
import { StoreCategorySection } from "@/components/store/store-category-section";
import { StoreHeroBanner } from "@/components/store/store-hero-banner";
import { StoreProductSlider } from "@/components/store/store-product-slider";
import { StoreTopSelling } from "@/components/store/store-top-selling";
import { StoreTrustShowcase } from "@/components/store/store-trust-showcase";
import { StoreVideoGallery } from "@/components/store/store-video-gallery";
import { getActivePricingContext } from "@/modules/pricing/queries";
import {
  getStoreCategoryProductsCached,
  getStoreHomeDataCached,
} from "@/modules/sales/queries";
import type { StoreProductCard } from "@/modules/sales/queries";
import { getSiteSettings } from "@/modules/settings/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: settings.metaTitle || settings.siteName,
    description: settings.metaDescription || settings.tagline,
  };
}

export default async function StoreHomePage() {
  const [{ featured, topSelling, rootCategories }, settings, pricingCtx] =
    await Promise.all([
      getStoreHomeDataCached(),
      getSiteSettings(),
      getActivePricingContext(),
    ]);

  const activeEventBanner = pricingCtx.specialDays.find(
    (sd) => sd.bannerImage && sd.bannerImage.trim() !== "",
  );
  const hasCmsYearlySection = settings.homeSections.some(
    (s) => s.type === "yearly_promotions",
  );

  const activeSections = settings.homeSections.filter((s) => s.enabled);
  const categoryProductsMap = new Map<string, StoreProductCard[]>();

  await Promise.all(
    activeSections
      .filter(
        (s) =>
          s.type === "category_products" &&
          ((s.categorySlug !== undefined && s.categorySlug !== "") ||
            (s.categorySlugs !== undefined && s.categorySlugs.length > 0)),
      )
      .map(async (s) => {
        const limit = s.limit ?? 8;
        const slugs = Array.from(
          new Set(
            [s.categorySlug ?? "", ...(s.categorySlugs ?? [])].filter(
              (slug) => slug !== "",
            ),
          ),
        );
        const lists = await Promise.all(
          slugs.map((slug) => getStoreCategoryProductsCached(slug, limit)),
        );
        const merged = new Map<string, StoreProductCard>();
        for (const list of lists) {
          for (const item of list) {
            if (!merged.has(item.id)) merged.set(item.id, item);
          }
        }
        const items = Array.from(merged.values())
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          )
          .slice(0, limit);
        categoryProductsMap.set(s.id, items);
      }),
  );

  return (
    <div className="flex flex-col gap-10 sm:gap-12 lg:gap-20 w-full font-sans [&>section]:my-0">
      {!hasCmsYearlySection && activeEventBanner && activeEventBanner.bannerImage && (
        <Link
          href="/products"
          className="block relative w-full h-36 sm:h-48 lg:h-56 rounded-2xl overflow-hidden border border-brand-border/20 shadow-card-sm group"
        >
          <Image
            src={activeEventBanner.bannerImage}
            alt={activeEventBanner.name}
            fill
            unoptimized
            className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent flex flex-col justify-center px-6 sm:px-10 text-white">
            <span className="inline-block w-fit bg-[#5F9118] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">
              {activeEventBanner.discountType === "percentage" ||
              activeEventBanner.discountType === "pct"
                ? `${activeEventBanner.value}% ছাড়`
                : `৳${Math.round(activeEventBanner.value / 100)} ছাড়`}
            </span>
            <h2 className="text-lg sm:text-2xl lg:text-3xl font-black drop-shadow">
              {activeEventBanner.name}
            </h2>
            {activeEventBanner.banner && (
              <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-lg drop-shadow">
                {activeEventBanner.banner}
              </p>
            )}
          </div>
        </Link>
      )}
      {activeSections.map((sec) => {
        if (sec.type === "yearly_promotions") {
          const activeEvents =
            typeof sec.limit === "number" && sec.limit > 0
              ? pricingCtx.specialDays.slice(0, sec.limit)
              : pricingCtx.specialDays;
          if (activeEvents.length === 0) return null;
          const targetLink = sec.link?.trim() || "/products";
          const ctaText = sec.buttonText?.trim() || "সব অফার দেখুন →";
          return (
            <section key={sec.id} className="space-y-4">
              {sec.title && (
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
                      {sec.title}
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {sec.subtitle}
                      </p>
                    )}
                  </div>
                  <Link
                    href={targetLink}
                    className="text-xs font-bold text-[#5F9118] hover:underline"
                  >
                    {ctaText}
                  </Link>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeEvents.map((ev) => {
                  const bannerImg = ev.bannerImage || sec.image || "";
                  return (
                  <Link
                    key={ev.id}
                    href={targetLink}
                    className="relative rounded-2xl overflow-hidden border border-brand-border/20 shadow-card-sm bg-[#0F3F0D] text-white h-40 sm:h-48 group block"
                  >
                    {bannerImg !== "" && (
                      <Image
                        src={bannerImg}
                        alt={ev.name}
                        fill
                        unoptimized
                        className="object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent flex flex-col justify-center px-5 sm:px-7">
                      <span className="inline-block w-fit bg-[#5F9118] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">
                        {ev.discountType === "percentage" ||
                        ev.discountType === "pct"
                          ? `${ev.value}% ছাড়`
                          : `৳${Math.round(ev.value / 100)} ছাড়`}
                      </span>
                      <h3 className="text-base sm:text-xl font-black drop-shadow">
                        {ev.name}
                      </h3>
                      {ev.banner && (
                        <p className="text-xs text-slate-200 mt-1 line-clamp-2">
                          {ev.banner}
                        </p>
                      )}
                    </div>
                  </Link>
                  );
                })}
              </div>
            </section>
          );
        }
        if (sec.type === "hero_banner") {
          return (
            <StoreHeroBanner
              key={sec.id}
              slides={settings.heroSlides}
              sideTop={settings.heroSideTop}
              sideBottom={settings.heroSideBottom}
            />
          );
        }

        if (sec.type === "category_grid") {
          const selectedSlugs = sec.categorySlugs ?? [];
          const filteredCats =
            selectedSlugs.length > 0
              ? rootCategories.filter((c) => selectedSlugs.includes(c.slug))
              : rootCategories;
          return (
            <StoreCategorySection
              key={sec.id}
              categories={filteredCats}
              title={sec.title || settings.categorySectionTitle}
              subtitle={sec.subtitle || settings.categorySectionSubtitle}
            />
          );
        }

        if (sec.type === "category_products") {
          const items = categoryProductsMap.get(sec.id) ?? [];
          if (items.length === 0) return null;
          const matchedCat = rootCategories.find(
            (c) => c.slug === sec.categorySlug,
          );
          return (
            <StoreProductSlider
              key={sec.id}
              title={sec.title || matchedCat?.name || "Category Products"}
              subtitle={sec.subtitle ?? ""}
              products={items}
              viewAllHref={
                sec.categorySlug
                  ? `/products?category=${encodeURIComponent(sec.categorySlug)}`
                  : "/products"
              }
            />
          );
        }

        if (sec.type === "top_selling") {
          return (
            <StoreTopSelling
              key={sec.id}
              products={topSelling.slice(0, sec.limit ?? 8)}
              title={sec.title || settings.topSellingTitle}
            />
          );
        }

        if (sec.type === "featured_products") {
          return (
            <StoreProductSlider
              key={sec.id}
              title={sec.title || settings.featuredSectionTitle}
              subtitle={sec.subtitle || settings.featuredSectionSubtitle}
              products={featured.slice(0, sec.limit ?? 12)}
              viewAllHref="/products"
            />
          );
        }

        if (sec.type === "promo_banner") {
          return (
            <section
              key={sec.id}
              className="relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0F3F0D] text-white shadow-sm h-52 sm:h-64 md:h-72"
            >
              {sec.image && (
                <Image
                  src={sec.image}
                  alt={sec.title || "Promotional Banner"}
                  fill
                  unoptimized
                  className="object-cover opacity-80"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#0F3F0D]/90 via-[#0F3F0D]/55 to-transparent flex flex-col justify-center p-6 sm:p-10 space-y-2.5 max-w-2xl">
                {sec.title && (
                  <h2 className="text-xl sm:text-3xl font-black tracking-tight m-0">
                    {sec.title}
                  </h2>
                )}
                {sec.subtitle && (
                  <p className="text-xs sm:text-sm text-slate-100 m-0">
                    {sec.subtitle}
                  </p>
                )}
                {sec.link && (
                  <div className="pt-1">
                    <Link
                      href={sec.link}
                      className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#E8B65D] hover:bg-[#dfb04d] text-[#0F2920] font-black text-xs sm:text-sm transition"
                    >
                      {sec.buttonText || "এখনই দেখুন"}
                    </Link>
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (sec.type === "trust_showcase") {
          return (
            <StoreTrustShowcase key={sec.id} config={settings.trustSection} />
          );
        }

        if (sec.type === "video_gallery") {
          return (
            <StoreVideoGallery
              key={sec.id}
              videos={settings.storeVideos}
              title={sec.title || settings.videoGalleryTitle}
            />
          );
        }

        if (sec.type === "campaign_bento") {
          return (
            <StoreCampaignBento
              key={sec.id}
              config={settings.campaignBento}
              supportPhone={settings.supportPhone}
            />
          );
        }

        return null;
      })}
    </div>
  );
}
