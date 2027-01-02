import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  like,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { getDb } from "@/lib/db";
import {
  brands,
  categories,
  productCategories,
  productImages,
  productOptions,
  products,
  reviews,
  variants,
} from "@/modules/catalog/schema";
import { cartItems, carts, customers, orderEvents, orderItems, orders } from "@/modules/sales/schema";
import { computeFlatUnitPrice } from "@/modules/sales/service";

const STORE_PAGE_SIZE = 16;

export interface StoreProductCard {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: number;
  salePrice: number | null;
  compareAtPrice: number | null;
  brandName: string | null;
  imageUrl: string | null;
  defaultVariantId: string | null;
  totalStock: number;
  avgRating: number;
  reviewCount: number;
  createdAt: Date;
}

export const getStoreHomeDataCached = unstable_cache(
  async () => {
    const db = getDb();
    const [featured, topSelling, rootCategories, allBrands, totalCountRows] =
      await Promise.all([
        db
          .select({
            id: products.id,
            name: products.name,
            slug: products.slug,
            description: products.description,
            basePrice: products.basePrice,
            salePrice: products.salePrice,
            compareAtPrice: products.compareAtPrice,
            brandName: brands.name,
            createdAt: products.createdAt,
            imageUrl: sql<string | null>`(
              SELECT pi.url
              FROM product_images pi
              WHERE pi.product_id = products.id
              ORDER BY pi.position ASC
              LIMIT 1
            )`,
            defaultVariantId: sql<string | null>`(
              SELECT v.id
              FROM variants v
              WHERE v.product_id = products.id
              ORDER BY v.is_default DESC, v.created_at ASC
              LIMIT 1
            )`,
            totalStock: sql<number>`CAST(COALESCE((
              SELECT SUM(v.stock)
              FROM variants v
              WHERE v.product_id = products.id
            ), 0) AS SIGNED)`,
            avgRating: sql<number>`CAST(COALESCE((
              SELECT AVG(r.rating)
              FROM reviews r
              WHERE r.product_id = products.id
                AND r.status = 'approved'
            ), 5) AS DOUBLE)`,
            reviewCount: sql<number>`CAST(COALESCE((
              SELECT COUNT(*)
              FROM reviews r
              WHERE r.product_id = products.id
                AND r.status = 'approved'
            ), 0) AS SIGNED)`,
            categorySlugs: sql<string>`COALESCE((
              SELECT GROUP_CONCAT(c.slug)
              FROM product_categories pc
              INNER JOIN categories c ON c.id = pc.category_id
              WHERE pc.product_id = products.id
            ), '')`,
          })
          .from(products)
          .leftJoin(brands, eq(products.brandId, brands.id))
          .where(and(eq(products.status, "active"), isNull(products.deletedAt)))
          .orderBy(desc(products.createdAt))
          .limit(24),
        db
          .select({
            id: products.id,
            name: products.name,
            slug: products.slug,
            basePrice: products.basePrice,
            salePrice: products.salePrice,
            compareAtPrice: products.compareAtPrice,
            brandName: brands.name,
            createdAt: products.createdAt,
            imageUrl: sql<string | null>`(
              SELECT pi.url
              FROM product_images pi
              WHERE pi.product_id = products.id
              ORDER BY pi.position ASC
              LIMIT 1
            )`,
            defaultVariantId: sql<string | null>`(
              SELECT v.id
              FROM variants v
              WHERE v.product_id = products.id
              ORDER BY v.is_default DESC, v.created_at ASC
              LIMIT 1
            )`,
            soldQty: sql<number>`CAST(COALESCE((
              SELECT SUM(oi.qty)
              FROM order_items oi
              INNER JOIN variants v ON v.id = oi.variant_id
              WHERE v.product_id = products.id
            ), 0) AS SIGNED)`,
          })
          .from(products)
          .leftJoin(brands, eq(products.brandId, brands.id))
          .where(and(eq(products.status, "active"), isNull(products.deletedAt)))
          .orderBy(
            desc(sql`COALESCE((
              SELECT SUM(oi.qty)
              FROM order_items oi
              INNER JOIN variants v ON v.id = oi.variant_id
              WHERE v.product_id = products.id
            ), 0)`),
            desc(products.createdAt),
          )
          .limit(6),
        db
          .select({
            id: categories.id,
            name: categories.name,
            slug: categories.slug,
            imageUrl: sql<string | null>`COALESCE(
              NULLIF(${categories.imageUrl}, ''),
              (
                SELECT pi.url
                FROM product_images pi
                INNER JOIN product_categories pc ON pc.product_id = pi.product_id
                WHERE pc.category_id = categories.id
                ORDER BY pi.position ASC
                LIMIT 1
              )
            )`,
          })
          .from(categories)
          .where(
            and(
              eq(categories.depth, 0),
              eq(categories.status, "active"),
              isNull(categories.deletedAt),
            ),
          )
          .orderBy(asc(categories.position), asc(categories.name))
          .limit(12),
        db
          .select({
            id: brands.id,
            name: brands.name,
            slug: brands.slug,
          })
          .from(brands)
          .where(isNull(brands.deletedAt))
          .orderBy(asc(brands.name))
          .limit(8),
        db
          .select({ count: sql<number>`CAST(COUNT(*) AS SIGNED)` })
          .from(products)
          .where(and(eq(products.status, "active"), isNull(products.deletedAt))),
      ]);

    const totalActiveProducts = totalCountRows[0]?.count ?? 0;

    const hasCategory = (
      item: (typeof featured)[number],
      slugs: readonly string[],
    ): boolean => {
      const itemSlugs = (item.categorySlugs ?? "").split(",");
      return slugs.some((slug) => itemSlugs.includes(slug));
    };

    const honeyOil = featured.filter((item) =>
      hasCategory(item, ["honey", "oil"]),
    );
    const nutsDates = featured.filter((item) =>
      hasCategory(item, ["nuts", "dates", "special"]),
    );

    return {
      featured,
      topSelling,
      honeyOil,
      nutsDates,
      rootCategories,
      allBrands,
      totalActiveProducts,
    };
  },
  ["store-home-data"],
  { tags: ["products", "categories", "brands", "orders"] },
);

export const getStoreCategoryProductsCached = unstable_cache(
  async (categorySlug: string, limit = 8): Promise<StoreProductCard[]> => {
    const res = await listStoreProductsCursor({ categorySlug, limit });
    return res.items;
  },
  ["store-category-products"],
  { revalidate: 60, tags: ["products", "categories"] },
);

export async function listStoreProductsCursor(opts: {
  cursor?: string | null;
  limit?: number;
  categorySlug?: string;
  brandSlug?: string;
  search?: string;
  sort?: "newest" | "price_asc" | "price_desc";
}): Promise<{ items: StoreProductCard[]; nextCursor: string | null }> {
  const db = getDb();
  const limit = Math.min(opts.limit ?? STORE_PAGE_SIZE, 48);
  const conditions = [
    eq(products.status, "active"),
    isNull(products.deletedAt),
  ];

  if (opts.brandSlug !== undefined && opts.brandSlug !== "") {
    conditions.push(eq(brands.slug, opts.brandSlug));
  }

  if (opts.categorySlug !== undefined && opts.categorySlug !== "") {
    const catRows = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.slug, opts.categorySlug), isNull(categories.deletedAt)))
      .limit(1);
    const cat = catRows[0];
    if (cat === undefined) {
      return { items: [], nextCursor: null };
    }
    const prodIds = await db
      .select({ productId: productCategories.productId })
      .from(productCategories)
      .where(eq(productCategories.categoryId, cat.id));
    if (prodIds.length === 0) {
      return { items: [], nextCursor: null };
    }
    conditions.push(
      inArray(
        products.id,
        prodIds.map((p) => p.productId),
      ),
    );
  }

  if (opts.search !== undefined && opts.search.trim() !== "") {
    const term = `%${opts.search.trim()}%`;
    const searchCond = or(like(products.name, term), like(products.description, term));
    if (searchCond !== undefined) {
      conditions.push(searchCond);
    }
  }

  if (opts.cursor !== undefined && opts.cursor !== null && opts.cursor !== "") {
    conditions.push(lt(products.createdAt, new Date(opts.cursor)));
  }

  const orderByClause =
    opts.sort === "price_asc"
      ? asc(products.basePrice)
      : opts.sort === "price_desc"
        ? desc(products.basePrice)
        : desc(products.createdAt);

  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      description: products.description,
      basePrice: products.basePrice,
      salePrice: products.salePrice,
      compareAtPrice: products.compareAtPrice,
      brandName: brands.name,
      createdAt: products.createdAt,
      imageUrl: sql<string | null>`(
        SELECT pi.url
        FROM product_images pi
        WHERE pi.product_id = products.id
        ORDER BY pi.position ASC
        LIMIT 1
      )`,
      defaultVariantId: sql<string | null>`(
        SELECT v.id
        FROM variants v
        WHERE v.product_id = products.id
        ORDER BY v.is_default DESC, v.created_at ASC
        LIMIT 1
      )`,
      totalStock: sql<number>`CAST(COALESCE((
        SELECT SUM(v.stock)
        FROM variants v
        WHERE v.product_id = products.id
      ), 0) AS SIGNED)`,
      avgRating: sql<number>`CAST(COALESCE((
        SELECT AVG(r.rating)
        FROM reviews r
        WHERE r.product_id = products.id
          AND r.status = 'approved'
      ), 5) AS DOUBLE)`,
      reviewCount: sql<number>`CAST(COALESCE((
        SELECT COUNT(*)
        FROM reviews r
        WHERE r.product_id = products.id
          AND r.status = 'approved'
      ), 0) AS SIGNED)`,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(...conditions))
    .orderBy(orderByClause)
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  return {
    items,
    nextCursor: hasMore && last !== undefined ? last.createdAt.toISOString() : null,
  };
}

export const getStoreProductBySlugCached = unstable_cache(
  async (slug: string) => {
    const db = getDb();
    const productRows = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.slug, slug),
          eq(products.status, "active"),
          isNull(products.deletedAt),
        ),
      )
      .limit(1);
    const product = productRows[0];
    if (product === undefined) {
      return null;
    }

    const [
      brandRows,
      imageRows,
      optionRows,
      variantRows,
      productReviews,
      related,
    ] = await Promise.all([
      product.brandId !== null
        ? db
            .select({ id: brands.id, name: brands.name, slug: brands.slug })
            .from(brands)
            .where(eq(brands.id, product.brandId))
            .limit(1)
        : Promise.resolve([]),
      db
        .select({
          id: productImages.id,
          url: productImages.url,
          alt: productImages.alt,
          position: productImages.position,
        })
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .orderBy(asc(productImages.position)),
      db
        .select({
          id: productOptions.id,
          name: productOptions.name,
          position: productOptions.position,
          values: productOptions.values,
        })
        .from(productOptions)
        .where(eq(productOptions.productId, product.id))
        .orderBy(asc(productOptions.position)),
      db
        .select({
          id: variants.id,
          sku: variants.sku,
          price: variants.price,
          compareAtPrice: variants.compareAtPrice,
          stock: variants.stock,
          optionValues: variants.optionValues,
          imageId: variants.imageId,
          isDefault: variants.isDefault,
        })
        .from(variants)
        .where(
          and(eq(variants.productId, product.id), isNull(variants.deletedAt)),
        ),
      db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          title: reviews.title,
          body: reviews.body,
          isVerified: reviews.isVerified,
          createdAt: reviews.createdAt,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.productId, product.id),
            eq(reviews.status, "approved"),
          ),
        )
        .orderBy(desc(reviews.createdAt))
        .limit(10),
      db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          basePrice: products.basePrice,
          salePrice: products.salePrice,
          compareAtPrice: products.compareAtPrice,
          brandName: brands.name,
          createdAt: products.createdAt,
          imageUrl: sql<string | null>`(
            SELECT pi.url
            FROM product_images pi
            WHERE pi.product_id = products.id
            ORDER BY pi.position ASC
            LIMIT 1
          )`,
        })
        .from(products)
        .leftJoin(brands, eq(products.brandId, brands.id))
        .where(
          and(
            eq(products.status, "active"),
            isNull(products.deletedAt),
            ne(products.id, product.id),
          ),
        )
        .orderBy(desc(products.createdAt))
        .limit(4),
    ]);

    return {
      product: {
        ...product,
        brand: brandRows[0] ?? null,
        images: imageRows,
        options: optionRows,
        variants: variantRows,
        reviews: productReviews,
      },
      related,
    };
  },
  ["store-pdp"],
  { tags: ["products"] },
);

export interface CartViewItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  optionValues: Record<string, string>;
  qty: number;
  unitPrice: number;
  stock: number;
}

export async function getActiveCartView(
  sessionId: string | null,
  userId: string | null,
): Promise<{ cartId: string | null; items: CartViewItem[]; subtotal: number }> {
  if (sessionId === null && userId === null) {
    return { cartId: null, items: [], subtotal: 0 };
  }
  const db = getDb();
  const cartRows = await db
    .select({ id: carts.id })
    .from(carts)
    .where(
      userId !== null
        ? and(eq(carts.userId, userId), eq(carts.status, "active"))
        : and(eq(carts.sessionId, sessionId ?? ""), eq(carts.status, "active")),
    )
    .limit(1);

  const cart = cartRows[0];
  if (cart === undefined) {
    return { cartId: null, items: [], subtotal: 0 };
  }

  const rows = await db
    .select({
      variantId: variants.id,
      productId: products.id,
      productName: products.name,
      productSlug: products.slug,
      sku: variants.sku,
      optionValues: variants.optionValues,
      qty: cartItems.qty,
      variantPrice: variants.price,
      salePrice: products.salePrice,
      stock: variants.stock,
    })
    .from(cartItems)
    .innerJoin(variants, eq(cartItems.variantId, variants.id))
    .innerJoin(products, eq(variants.productId, products.id))
    .where(eq(cartItems.cartId, cart.id));

  const items: CartViewItem[] = rows.map((r) => ({
    variantId: r.variantId,
    productId: r.productId,
    productName: r.productName,
    productSlug: r.productSlug,
    sku: r.sku,
    optionValues: r.optionValues,
    qty: r.qty,
    unitPrice: computeFlatUnitPrice(r.variantPrice, r.salePrice),
    stock: r.stock,
  }));

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  return { cartId: cart.id, items, subtotal };
}

export async function getOrderSuccessSummary(orderNumber: string) {
  const db = getDb();
  const rows = await db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      subtotal: orders.subtotal,
      shippingFee: orders.shippingFee,
      total: orders.total,
      shippingAddress: orders.shippingAddress,
      createdAt: orders.createdAt,
      customerPhone: customers.phone,
      customerName: customers.name,
      isGuest: customers.isGuest,
    })
    .from(orders)
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .where(and(eq(orders.number, orderNumber), isNull(orders.deletedAt)))
    .limit(1);

  const order = rows[0];
  if (order === undefined) {
    return null;
  }

  const [items, events] = await Promise.all([
    db
      .select({
        id: orderItems.id,
        nameSnapshot: orderItems.nameSnapshot,
        skuSnapshot: orderItems.skuSnapshot,
        qty: orderItems.qty,
        priceSnapshot: orderItems.priceSnapshot,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id)),
    db
      .select({
        id: orderEvents.id,
        fromStatus: orderEvents.fromStatus,
        toStatus: orderEvents.toStatus,
        note: orderEvents.note,
        createdAt: orderEvents.createdAt,
      })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt)),
  ]);

  return { order, items, events };
}
