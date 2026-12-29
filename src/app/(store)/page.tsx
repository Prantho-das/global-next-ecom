import type { Metadata } from "next";

import { StoreCampaignBento } from "@/components/store/store-campaign-bento";
import { StoreCategorySection } from "@/components/store/store-category-section";
import { StoreHeroBanner } from "@/components/store/store-hero-banner";
import { StoreProductSlider } from "@/components/store/store-product-slider";
import { StoreTopSelling } from "@/components/store/store-top-selling";
import { StoreTrustShowcase } from "@/components/store/store-trust-showcase";
import { StoreVideoGallery } from "@/components/store/store-video-gallery";
import { getStoreHomeDataCached } from "@/modules/sales/queries";
import { getSiteSettings } from "@/modules/settings/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: settings.metaTitle || settings.siteName,
    description: settings.metaDescription || settings.tagline,
  };
}

export default async function StoreHomePage() {
  const [
    { featured, topSelling, honeyOil, nutsDates, rootCategories },
    settings,
  ] = await Promise.all([getStoreHomeDataCached(), getSiteSettings()]);

  return (
    <div className="flex flex-col gap-20 sm:gap-28 lg:gap-32 w-full font-sans [&>section]:my-0">
      <StoreHeroBanner
        slides={settings.heroSlides}
        sideTop={settings.heroSideTop}
        sideBottom={settings.heroSideBottom}
      />

      <StoreCategorySection
        categories={rootCategories}
        title={settings.categorySectionTitle}
        subtitle={settings.categorySectionSubtitle}
      />

      <StoreTopSelling
        products={topSelling}
        title={settings.topSellingTitle}
      />

      <StoreProductSlider
        title={settings.featuredSectionTitle}
        subtitle={settings.featuredSectionSubtitle}
        products={featured}
        viewAllHref="/products"
      />

      <StoreProductSlider
        title={settings.honeyOilSectionTitle}
        subtitle={settings.honeyOilSectionSubtitle}
        products={honeyOil}
        viewAllHref="/products?category=honey"
      />

      <StoreProductSlider
        title={settings.nutsDatesSectionTitle}
        subtitle={settings.nutsDatesSectionSubtitle}
        products={nutsDates}
        viewAllHref="/products?category=nuts"
      />

      <StoreTrustShowcase config={settings.trustSection} />

      <StoreVideoGallery
        videos={settings.storeVideos}
        title={settings.videoGalleryTitle}
      />

      <StoreCampaignBento
        config={settings.campaignBento}
        supportPhone={settings.supportPhone}
      />
    </div>
  );
}
