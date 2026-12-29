import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SuppliersManager } from "@/components/admin/suppliers-manager";
import { getSession } from "@/lib/auth";
import { checkPermission } from "@/lib/guard";
import { listSuppliersCached } from "@/modules/catalog/queries";

export const metadata: Metadata = {
  title: "Suppliers | Admin",
};

export default async function AdminSuppliersPage() {
  const session = await getSession();
  const userId = session?.user?.id ?? null;
  if (!(await checkPermission(userId, "stock:view"))) {
    redirect("/admin");
  }

  const suppliers = await listSuppliersCached();

  return (
    <section aria-labelledby="suppliers-heading" className="space-y-4">
      <h2 id="suppliers-heading" className="sr-only">
        Suppliers
      </h2>
      <SuppliersManager initialSuppliers={suppliers} />
    </section>
  );
}
