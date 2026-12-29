import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FraudManager } from "@/components/admin/fraud-manager";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkPermission } from "@/lib/guard";
import { blacklist, fraudChecks, fraudRules } from "@/modules/fraud/schema";
import { customers, orders } from "@/modules/sales/schema";

export const metadata: Metadata = {
  title: "Fraud Queue | Admin",
};

export default async function AdminFraudPage() {
  const session = await getSession();
  if (!(await checkPermission(session?.user?.id ?? null, "fraud:view"))) {
    redirect("/admin");
  }

  const db = getDb();
  const [checks, rules, entries] = await Promise.all([
    db
      .select({
        id: fraudChecks.id,
        orderId: fraudChecks.orderId,
        score: fraudChecks.score,
        decision: fraudChecks.decision,
        signals: fraudChecks.signals,
        createdAt: fraudChecks.createdAt,
        orderNumber: orders.number,
        customerPhone: customers.phone,
      })
      .from(fraudChecks)
      .leftJoin(orders, eq(fraudChecks.orderId, orders.id))
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .orderBy(desc(fraudChecks.createdAt))
      .limit(50),
    db.select().from(fraudRules),
    db.select().from(blacklist).orderBy(desc(blacklist.createdAt)).limit(50),
  ]);

  return (
    <section aria-labelledby="fraud-heading" className="space-y-4">
      <FraudManager
        checks={checks.map((c) => ({
          id: c.id,
          orderId: c.orderId,
          orderNumber: c.orderNumber,
          customerPhone: c.customerPhone,
          score: c.score,
          decision: c.decision,
          signals: c.signals,
          createdAt: c.createdAt.toISOString(),
        }))}
        rules={rules.map((r) => ({
          key: r.key,
          weight: r.weight,
          enabled: r.enabled,
        }))}
        entries={entries.map((e) => ({
          id: e.id,
          type: e.type,
          value: e.value,
          reason: e.reason,
        }))}
      />
    </section>
  );
}
