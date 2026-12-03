import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CmsManager } from "@/components/admin/cms-manager";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/guard";
import {
  getBrandsCached,
  getCategoriesTreeCached,
} from "@/modules/catalog/queries";
import { getSiteSettings } from "@/modules/settings/queries";

export const metadata: Metadata = {
  title: "CMS & Navigation | Admin",
};

export default async function AdminCmsPage() {
  const session = await getSession();
  if (!(await checkPermission(session?.user?.id ?? null, "setting:view"))) {
    redirect("/admin");
  }

  const [settings, categories, brands] = await Promise.all([
    getSiteSettings(),
    getCategoriesTreeCached(),
    getBrandsCached(),
  ]);

  return (
    <section aria-labelledby="cms-heading" className="space-y-4">
      <h2 id="cms-heading" className="sr-only">
        Storefront CMS &amp; Navigation
      </h2>
      <CmsManager
        initialSettings={settings}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        }))}
        brands={brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
        }))}
      />
    </section>
  );
}
