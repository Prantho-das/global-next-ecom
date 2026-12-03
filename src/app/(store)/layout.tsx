import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { CartDrawer } from "@/components/store/cart-drawer";
import { MobileBottomNav } from "@/components/store/mobile-bottom-nav";
import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { StoreSidebar } from "@/components/store/store-sidebar";
import { TrackingPixels } from "@/components/store/tracking-pixels";
import { getSession } from "@/lib/auth";
import { getCategoriesTreeCached } from "@/modules/catalog/queries";
import { getActivePricingContext } from "@/modules/pricing/queries";
import { getActiveCartView, getStoreHomeDataCached } from "@/modules/sales/queries";
import { getSiteSettings } from "@/modules/settings/queries";

export default async function StoreLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [session, cookieStore, settings, pricingCtx, categories, homeData] =
    await Promise.all([
      getSession(),
      cookies(),
      getSiteSettings(),
      getActivePricingContext(),
      getCategoriesTreeCached(),
      getStoreHomeDataCached(),
    ]);

  const activeEventBanner =
    pricingCtx.specialDays.find(
      (sd) =>
        sd.banner !== undefined && sd.banner !== null && sd.banner.trim() !== "",
    )?.banner ?? "";

  const topBannerText =
    activeEventBanner !== ""
      ? activeEventBanner
      : settings.announcementBar.trim();

  if (settings.maintenanceMode) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 text-center bg-slate-100 font-sans">
        <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full border border-slate-200">
          <h1 className="text-2xl font-black text-slate-800 mb-2">
            {settings.siteName} is Under Maintenance
          </h1>
          <p className="text-sm text-slate-500">
            We are upgrading our store. Please check back shortly or contact{" "}
            <span className="font-semibold text-slate-700">
              {settings.supportEmail}
            </span>
            .
          </p>
        </div>
      </main>
    );
  }

  const sessionId = cookieStore.get("ecom_cart_sid")?.value ?? null;
  const userId = session?.user?.id ?? null;
  const cart = await getActiveCartView(sessionId, userId);
  const cartCount = cart.items.reduce((sum, i) => sum + i.qty, 0);

  const activeCategories = categories.filter((c) => c.status === "active");
  const rootCategories = activeCategories.filter((c) => c.parentId === null);
  const headerCategories = rootCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }));
  const sidebarCategories = rootCategories.map((root) => ({
    id: root.id,
    name: root.name,
    slug: root.slug,
    subcategories: activeCategories
      .filter((child) => child.parentId === root.id)
      .map((child) => ({ label: child.name, slug: child.slug })),
  }));

  const mainMenu =
    settings.menus.find((m) => m.handle === "main-menu")?.items ?? [];
  const footerMenu =
    settings.menus.find((m) => m.handle === "footer-menu")?.items ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff] text-[#1e293b] font-sans antialiased selection:bg-[#E8B65D] selection:text-[#0F2920] w-full">
      <StoreHeader
        siteName={settings.siteName}
        tagline={settings.tagline}
        supportPhone={settings.supportPhone}
        logoUrl={settings.logoUrl}
        announcement={topBannerText}
        searchPlaceholder={settings.searchPlaceholder}
        cartCount={cartCount}
        categories={headerCategories}
        mainMenu={mainMenu}
      />

      <div className="w-full flex items-start flex-1 min-h-0">
        <StoreSidebar
          categories={sidebarCategories}
          totalProductCount={homeData.totalActiveProducts}
          supportPhone={settings.supportPhone}
        />

        <main className="flex-1 flex flex-col gap-4 sm:gap-6 min-w-0 overflow-x-hidden px-3 sm:px-4 lg:px-6 pt-4 sm:pt-5 lg:pt-6 pb-6">
          {children}
        </main>
      </div>

      <StoreFooter
        siteName={settings.siteName}
        tagline={settings.tagline}
        supportEmail={settings.supportEmail}
        supportPhone={settings.supportPhone}
        storeAddress={settings.storeAddress}
        logoUrl={settings.logoUrl}
        categories={headerCategories.slice(0, 4)}
        footerMenu={footerMenu}
      />

      <MobileBottomNav cartCount={cartCount} />

      <CartDrawer items={cart.items} subtotal={cart.subtotal} />

      <TrackingPixels
        metaPixelId={settings.metaPixelId}
        ga4MeasurementId={settings.ga4MeasurementId}
      />
    </div>
  );
}
