import { and, eq, isNull } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { products, variants } from "@/modules/catalog/schema";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const db = getDb();
  const rows = await db
    .select({
      id: variants.id,
      price: variants.price,
      compareAtPrice: variants.compareAtPrice,
      stock: variants.stock,
      salePrice: products.salePrice,
    })
    .from(variants)
    .innerJoin(products, eq(variants.productId, products.id))
    .where(
      and(
        eq(variants.id, id),
        isNull(variants.deletedAt),
        isNull(products.deletedAt),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (row === undefined) {
    return Response.json({ error: "Variant not found" }, { status: 404 });
  }

  return Response.json(row, {
    headers: { "Cache-Control": "no-store" },
  });
}
