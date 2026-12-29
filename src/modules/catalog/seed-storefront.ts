import { randomUUID } from "crypto";
import { pathToFileURL } from "url";
import "dotenv/config";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { logger } from "@/lib/logger";
import {
  brands,
  categories,
  productCategories,
  productImages,
  products,
  reviews,
  variants,
} from "@/modules/catalog/schema";
import { DEFAULT_SITE_SETTINGS } from "@/modules/settings/queries";
import { siteSettings } from "@/modules/settings/schema";

type DbClient = ReturnType<typeof getDb>;

interface RawProduct {
  ref: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  originalPrice: number | null;
  unit: string;
  badge: string;
  image: string;
  createdAt: string;
}

const PRODUCTS: RawProduct[] = [
  {
    ref: "101",
    name: "প্রিমিয়াম দানাদার গাওয়া ঘি",
    slug: "premium-danadar-gawa-ghee",
    category: "oil",
    description: "খাঁটি গরুর দুধের মাখন থেকে তৈরি সুগন্ধি ঘি",
    price: 890,
    originalPrice: null,
    unit: "৫০০ গ্রাম",
    badge: "গাওয়া ঘি",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0f1c3-0b24-71db-96ad-e1ddaf47d0c4.webp",
    createdAt: "2026-12-10T12:00:00.000Z",
  },
  {
    ref: "102",
    name: "সরিষা ফুলের খাঁটি মধু",
    slug: "shorisha-fuler-khati-madhu",
    category: "honey",
    description: "প্রাকৃতিক চাকের কাঁচা মধু, পুষ্টিগুণে ভরপুর",
    price: 1100,
    originalPrice: null,
    unit: "২ কেজি",
    badge: "খাঁটি মধু",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0ec6f-bcb4-7172-a7c0-e8a41d1eaa4c.webp",
    createdAt: "2026-12-10T11:00:00.000Z",
  },
  {
    ref: "103",
    name: "কাঠের ঘানির খাঁটি সরিষার তেল",
    slug: "kather-ghanir-khati-shorishar-tel",
    category: "oil",
    description: "প্রথম চাপের খাঁটি ও ঝাঁঝালো কোল্ড-প্রেসড তেল",
    price: 320,
    originalPrice: null,
    unit: "১ লিটার",
    badge: "ঘানি ভাঙা",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/10/01a1717a-7b79-7806-8524-cd419b7fef80.webp",
    createdAt: "2026-12-10T10:00:00.000Z",
  },
  {
    ref: "104",
    name: "প্রিমিয়াম হানি নাটস (Honey Nuts)",
    slug: "premium-honey-nuts",
    category: "nuts",
    description: "৮+ প্রকার ড্রাই ফ্রুটস ও খাঁটি মধুর সংমিশ্রণ",
    price: 750,
    originalPrice: null,
    unit: "৫০০ গ্রাম",
    badge: "বেস্ট সেলার",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0ec79-c3da-7dc9-bf55-9a364479cbe5.webp",
    createdAt: "2026-12-10T09:00:00.000Z",
  },
  {
    ref: "105",
    name: "রসুনজিরা (মধু, রসুন ও কালোজিরা)",
    slug: "roshunzira",
    category: "dates",
    description: "প্রাকৃতিক রোগ প্রতিরোধ ক্ষমতা বৃদ্ধির মহৌষধ",
    price: 550,
    originalPrice: null,
    unit: "৪৫০ গ্রাম",
    badge: "ভেষজ টনিক",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/06/019ef93a-f9df-7731-9976-0ba2c308205f.webp",
    createdAt: "2026-12-10T08:00:00.000Z",
  },
  {
    ref: "106",
    name: "রোস্টেড প্রিমিয়াম কাজুবাদাম",
    slug: "roasted-premium-kajubadam",
    category: "nuts",
    description: "মুচমুচে ফ্রেশ ও পুষ্টিকর রোস্টেড নাট",
    price: 820,
    originalPrice: null,
    unit: "৫০০ গ্রাম",
    badge: "রোস্টেড",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0ed2c-9168-7fab-ba3c-1d2d1eec42a6.webp",
    createdAt: "2026-12-10T07:00:00.000Z",
  },
  {
    ref: "107",
    name: "কালোজিরা ফুলের প্রাকৃতিক মধু",
    slug: "kalojira-fuler-prakritik-madhu",
    category: "honey",
    description: "প্রাকৃতিক অ্যান্টিঅক্সিডেন্টে ভরপুর ঔষধি মধু",
    price: 950,
    originalPrice: null,
    unit: "১ কেজি",
    badge: "কালোজিরা মধু",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0f207-2dfe-7770-8dd7-8a2adaa31b48.webp",
    createdAt: "2026-12-10T06:00:00.000Z",
  },
  {
    ref: "108",
    name: "হেলথ বুস্টার অর্গানিক সিড মিক্স",
    slug: "health-booster-organic-seed-mix",
    category: "nuts",
    description: "চিয়া সিড, পাম্পকিন সিড, সানফ্লাওয়ার সিড",
    price: 650,
    originalPrice: null,
    unit: "৫০০ গ্রাম",
    badge: "সিড মিক্স",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0f209-acec-725e-9813-f29b83ef8a17.webp",
    createdAt: "2026-12-10T05:00:00.000Z",
  },
  {
    ref: "201",
    name: "গাওয়া ঘি ১ কেজি",
    slug: "gawa-ghee-1kg",
    category: "oil",
    description: "১০০% খাঁটি ও দানাদার গাওয়া ঘি",
    price: 1890,
    originalPrice: 1990,
    unit: "১ কেজি",
    badge: "সেরা বিক্রয়",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0f1c3-0b24-71db-96ad-e1ddaf47d0c4.webp",
    createdAt: "2026-12-20T12:00:00.000Z",
  },
  {
    ref: "202",
    name: "কালোজিরা মধু ১ কেজি",
    slug: "kalojira-madhu-1kg",
    category: "honey",
    description: "কালোজিরা ফুলের প্রাকৃতিক চাকের মধু",
    price: 1600,
    originalPrice: null,
    unit: "১ কেজি",
    badge: "ফ্রি উপহার",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0f207-2dfe-7770-8dd7-8a2adaa31b48.webp",
    createdAt: "2026-12-20T11:00:00.000Z",
  },
  {
    ref: "203",
    name: "সুন্দরবনের প্রাকৃতিক মধু ১ কেজি",
    slug: "sundarbaner-prakritik-madhu-1kg",
    category: "honey",
    description: "সুন্দরবনের প্রাকৃতিক চাক থেকে সংগৃহীত",
    price: 2300,
    originalPrice: 2500,
    unit: "১ কেজি",
    badge: "স্পেশাল ছাড়",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0ec6f-bcb4-7172-a7c0-e8a41d1eaa4c.webp",
    createdAt: "2026-12-20T10:00:00.000Z",
  },
  {
    ref: "204",
    name: "দেশি সরিষার তেল ৫ লিটার",
    slug: "deshi-shorishar-tel-5l",
    category: "oil",
    description: "কাঠের ঘানিতে ভাঙা খাঁটি সরিষার তেল",
    price: 1700,
    originalPrice: 1800,
    unit: "৫ লিটার",
    badge: "সেরা বিক্রয়",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/10/01a1717a-7b79-7806-8524-cd419b7fef80.webp",
    createdAt: "2026-12-20T09:00:00.000Z",
  },
  {
    ref: "205",
    name: "প্রিমিয়াম হানি নাটস ৫০০ গ্রাম",
    slug: "premium-honey-nuts-500g",
    category: "nuts",
    description: "৮+ প্রকার ড্রাই ফ্রুটস ও খাঁটি মধু",
    price: 750,
    originalPrice: 850,
    unit: "৫০০ গ্রাম",
    badge: "বেস্ট সেলার",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0ec79-c3da-7dc9-bf55-9a364479cbe5.webp",
    createdAt: "2026-12-20T08:00:00.000Z",
  },
  {
    ref: "206",
    name: "রোস্টেড প্রিমিয়াম কাজুবাদাম",
    slug: "roasted-premium-kajubadam-500g",
    category: "nuts",
    description: "মুচমুচে ফ্রেশ ও পুষ্টিকর রোস্টেড নাট",
    price: 820,
    originalPrice: 900,
    unit: "৫০০ গ্রাম",
    badge: "রোস্টেড",
    image:
      "https://cdn.falaqfood.com/uploads/media/2026/09/01a0ed2c-9168-7fab-ba3c-1d2d1eec42a6.webp",
    createdAt: "2026-12-20T07:00:00.000Z",
  },
];

interface SubCategorySeed {
  label: string;
  slug: string;
  cat?: string;
  keyword?: string;
}

interface RootCategorySeed {
  id: string;
  name: string;
  subcategories: SubCategorySeed[];
}

const CATEGORIES: RootCategorySeed[] = [
  {
    id: "honey",
    name: "খাঁটি মধু কালেকশন",
    subcategories: [
      { label: "সব ধরনের মধু", slug: "honey-all", cat: "honey" },
      {
        label: "সরিষা ফুলের মধু",
        slug: "honey-shorisha-ful",
        keyword: "সরিষা ফুলের মধু",
      },
      {
        label: "কালোজিরা ফুলের মধু",
        slug: "honey-kalojira-ful",
        keyword: "কালোজিরা ফুলের",
      },
      {
        label: "ঔষধি মধু মিক্স",
        slug: "honey-oushodhi-mix",
        keyword: "রসুনজিরা",
      },
    ],
  },
  {
    id: "oil",
    name: "খাঁটি তেল ও ঘি",
    subcategories: [
      { label: "সকল তেল ও ঘি", slug: "oil-all", cat: "oil" },
      {
        label: "প্রিমিয়াম গাওয়া ঘি",
        slug: "oil-gawa-ghee",
        keyword: "গাওয়া ঘি",
      },
      {
        label: "কাঠের ঘানির সরিষার তেল",
        slug: "oil-shorishar-tel",
        keyword: "সরিষার তেল",
      },
    ],
  },
  {
    id: "nuts",
    name: "বাদাম ও স্বাস্থ্যকর বীজ",
    subcategories: [
      { label: "সকল বাদাম ও সিড", slug: "nuts-all", cat: "nuts" },
      {
        label: "প্রিমিয়াম হানি নাটস",
        slug: "nuts-honey-nuts",
        keyword: "হানি নাটস",
      },
      {
        label: "রোস্টেড কাজুবাদাম",
        slug: "nuts-roasted-cashew",
        keyword: "কাজুবাদাম",
      },
      {
        label: "অর্গানিক সিড মিক্স",
        slug: "nuts-seed-mix",
        keyword: "সিড মিক্স",
      },
    ],
  },
  {
    id: "special",
    name: "ভেষজ ও স্পেশাল প্যাক",
    subcategories: [
      { label: "সকল স্পেশাল আইটেম", slug: "special-all", cat: "dates" },
      {
        label: "রসুনজিরা টনিক",
        slug: "special-roshunzira",
        keyword: "রসুনজিরা",
      },
      {
        label: "প্রাইমাল গোল্ড কম্বো",
        slug: "special-primal-gold",
        keyword: "প্রাইমাল গোল্ড",
      },
    ],
  },
  {
    id: "dates",
    name: "মদিনার প্রিমিয়াম খেজুর",
    subcategories: [
      { label: "সকল খেজুর কালেকশন", slug: "dates-all", cat: "dates" },
      {
        label: "আজওয়া ও মরিয়ম",
        slug: "dates-ajwa-mariam",
        keyword: "খেজুর",
      },
      {
        label: "সুক্কারি প্রিমিয়াম",
        slug: "dates-sukkari",
        keyword: "খেজুর",
      },
    ],
  },
  {
    id: "spices",
    name: "খাঁটি গুঁড়া ও আস্ত মশলা",
    subcategories: [
      {
        label: "রান্নার স্পেশাল মশলা",
        slug: "spices-special-masala",
        keyword: "মশলা",
      },
      {
        label: "হলুদ ও মরিচ গুঁড়া",
        slug: "spices-turmeric-chili",
        keyword: "মশলা",
      },
      {
        label: "শাহী গরম মশলা",
        slug: "spices-shahi-masala",
        keyword: "শাহী",
      },
    ],
  },
  {
    id: "tea",
    name: "অর্গানিক গ্রিন টি ও পানীয়",
    subcategories: [
      { label: "অর্গানিক গ্রিন টি", slug: "tea-green", keyword: "টি" },
      { label: "ভেষজ চা ও ক্বাথ", slug: "tea-herbal", keyword: "চা" },
    ],
  },
  {
    id: "combo",
    name: "ফ্যামিলি কম্বো ও গিফট বক্স",
    subcategories: [
      { label: "পুষ্টি গিফট বক্স", slug: "combo-gift-box", keyword: "কম্বো" },
      {
        label: "সাপ্তাহিক বাজার কম্বো",
        slug: "combo-weekly-market",
        keyword: "প্যাক",
      },
    ],
  },
];

const REVIEWERS = [
  {
    name: "তানভীর আহমেদ",
    body: "সত্যি বলতে এরকম ফ্রেশ এবং আসল স্বাদের পণ্য বাজারে পাওয়া খুব কঠিন। প্যাকেজিং খুব সুন্দর ছিল এবং সময়মতো পেয়েছি।",
  },
  {
    name: "সাদিয়া তাসনিম",
    body: "আমার পরিবারের সবাই খুব পছন্দ করেছে। পণ্যের গুণমান ও রঙ দেখলেই খাঁটি মনে হয়। ধন্যবাদ BASA World-কে এত চমৎকার খাঁটি পণ্যের জন্য।",
  },
  {
    name: "মাহমুদুল হাসান",
    body: "ডেলিভারি ম্যানের সামনে খুলে দেখে নিয়েছি। কোনো প্রকার ভেজাল নেই, আমি ২য় বার অর্ডার করলাম। সার্ভিসও খুব দ্রুত।",
  },
  {
    name: "নাসরিন আক্তার",
    body: "বাচ্চাদের স্বাস্থ্যের কথা ভেবে নিয়েছিলাম। আসলেই ১০০% পিওর। প্যাকেজিং ও কাচের জারের কোয়ালিটি অত্যন্ত প্রিমিয়াম ছিল।",
  },
  {
    name: "ফারহান চৌধুরী",
    body: "অনলাইনে কেনাকাটা করে এতোটা সন্তুষ্ট কমই হই। অরিজিনাল টেস্ট ও অসাধারণ সুবাস। পরিবারের সবার জন্য নিয়মিত নেব।",
  },
];

const SETTING_GROUPS: Record<string, string[]> = {
  general: [
    "siteName",
    "tagline",
    "supportEmail",
    "supportPhone",
    "whatsappNumber",
    "storeAddress",
    "currency",
    "timezone",
    "announcementBar",
    "maintenanceMode",
    "logoUrl",
    "faviconUrl",
    "primaryColor",
  ],
  seo: ["metaTitle", "metaDescription", "ogImage", "robotsIndex"],
  tracking: [
    "metaPixelId",
    "metaCapiEnabled",
    "metaCapiAccessToken",
    "metaCapiTestEventCode",
    "ga4MeasurementId",
    "ga4ApiSecret",
    "gtmContainerId",
    "tiktokPixelId",
    "tiktokAccessToken",
  ],
  checkout: [
    "guestCheckoutEnabled",
    "requirePhoneOtp",
    "autoConfirmOrders",
    "orderPrefix",
    "minOrderAmount",
    "maxCodAmount",
    "taxRatePct",
    "shippingMode",
    "insideDhakaFee",
    "outsideDhakaFee",
    "defaultCountry",
    "shippingCountries",
    "shippingStates",
    "shippingLocations",
  ],
  notifications: [
    "smtpHost",
    "smtpPort",
    "smtpUser",
    "smtpFrom",
    "smsProvider",
    "smsSenderId",
  ],
  fraud: ["fraudAutoHoldScore"],
  storefront: [
    "heroSlides",
    "heroSideTop",
    "heroSideBottom",
    "storeVideos",
    "trustSection",
    "campaignBento",
    "searchPlaceholder",
    "categorySectionTitle",
    "categorySectionSubtitle",
    "topSellingTitle",
    "featuredSectionTitle",
    "featuredSectionSubtitle",
    "videoGalleryTitle",
    "honeyOilSectionTitle",
    "honeyOilSectionSubtitle",
    "nutsDatesSectionTitle",
    "nutsDatesSectionSubtitle",
  ],
};

export async function seedStorefront(db: DbClient = getDb()): Promise<{
  brandId: string;
  categoriesCount: number;
  productsCount: number;
  reviewsCount: number;
  settingsCount: number;
}> {
  const now = new Date();
  const brandId = "brand-basa-world";

  await db
    .insert(brands)
    .values({
      id: brandId,
      name: "BASA World",
      slug: "basa-world",
      status: "active",
      logoUrl: "/logo.png",
      seo: {
        title: "BASA World",
        description: "১০০% খাঁটি ও প্রাকৃতিক খাদ্যপণ্যের বিশ্বস্ত অনলাইন শপ",
      },
    })
    .onDuplicateKeyUpdate({
      set: {
        name: "BASA World",
        slug: "basa-world",
        status: "active",
        logoUrl: "/logo.png",
        updatedAt: now,
      },
    });

  let categoriesCount = 0;
  const categoryIdByRoot = new Map<string, string>();
  const childRules: Array<{
    id: string;
    rootId: string;
    cat?: string;
    keyword?: string;
  }> = [];

  for (const [rootIndex, root] of CATEGORIES.entries()) {
    const rootId = `cat-${root.id}`;
    categoryIdByRoot.set(root.id, rootId);
    await db
      .insert(categories)
      .values({
        id: rootId,
        parentId: null,
        name: root.name,
        slug: root.id,
        status: "active",
        path: `/${root.id}`,
        depth: 0,
        position: rootIndex,
        seo: { title: root.name },
      })
      .onDuplicateKeyUpdate({
        set: {
          parentId: null,
          name: root.name,
          slug: root.id,
          status: "active",
          path: `/${root.id}`,
          depth: 0,
          position: rootIndex,
          updatedAt: now,
        },
      });
    categoriesCount += 1;

    for (const [subIndex, sub] of root.subcategories.entries()) {
      const childId = `cat-${sub.slug}`;
      await db
        .insert(categories)
        .values({
          id: childId,
          parentId: rootId,
          name: sub.label,
          slug: sub.slug,
          status: "active",
          path: `/${root.id}/${sub.slug}`,
          depth: 1,
          position: subIndex,
          seo: { title: sub.label },
        })
        .onDuplicateKeyUpdate({
          set: {
            parentId: rootId,
            name: sub.label,
            slug: sub.slug,
            status: "active",
            path: `/${root.id}/${sub.slug}`,
            depth: 1,
            position: subIndex,
            updatedAt: now,
          },
        });
      categoriesCount += 1;
      childRules.push({
        id: childId,
        rootId: root.id,
        ...(sub.cat !== undefined ? { cat: sub.cat } : {}),
        ...(sub.keyword !== undefined ? { keyword: sub.keyword } : {}),
      });
    }
  }

  let reviewsCount = 0;

  for (const product of PRODUCTS) {
    const productId = `prod-${product.ref}`;
    const createdAt = new Date(product.createdAt);
    const productRow = {
      id: productId,
      name: product.name,
      slug: product.slug,
      status: "active",
      brandId,
      description: product.description,
      basePrice: product.price,
      salePrice: null,
      compareAtPrice: product.originalPrice,
      seo: {
        title: `${product.name} | BASA World`,
        description: product.description,
      },
      hasVariants: false,
      vendor: "BASA World",
      productType: product.category,
      tags: [product.badge, product.unit, "basa-world"],
      deletedAt: null,
      createdAt,
      updatedAt: now,
    };

    await db
      .insert(products)
      .values(productRow)
      .onDuplicateKeyUpdate({ set: productRow });

    await db.delete(productImages).where(eq(productImages.productId, productId));
    await db.insert(productImages).values({
      id: `img-${product.ref}`,
      productId,
      url: product.image,
      alt: product.name,
      position: 0,
    });

    const variantId = `var-${product.ref}`;
    const variantRow = {
      id: variantId,
      productId,
      sku: `BASA-${product.ref}`,
      price: product.price,
      compareAtPrice: product.originalPrice,
      costPrice: Math.round(product.price * 0.75),
      stock: 100,
      weightG: 500,
      optionValues: { পরিমাণ: product.unit },
      isDefault: true,
      deletedAt: null,
      createdAt,
      updatedAt: now,
    };
    await db
      .insert(variants)
      .values(variantRow)
      .onDuplicateKeyUpdate({ set: variantRow });

    const assignedCategoryIds = new Set<string>();
    const rootCategoryId = categoryIdByRoot.get(product.category);
    if (rootCategoryId !== undefined) {
      assignedCategoryIds.add(rootCategoryId);
    }
    if (product.category === "dates") {
      const specialId = categoryIdByRoot.get("special");
      if (specialId !== undefined) {
        assignedCategoryIds.add(specialId);
      }
    }
    for (const rule of childRules) {
      if (rule.cat !== undefined && product.category === rule.cat) {
        assignedCategoryIds.add(rule.id);
      }
      if (rule.keyword !== undefined && product.name.includes(rule.keyword)) {
        assignedCategoryIds.add(rule.id);
      }
    }

    await db
      .delete(productCategories)
      .where(eq(productCategories.productId, productId));
    await db.insert(productCategories).values(
      Array.from(assignedCategoryIds).map((categoryId) => ({
        id: `pc-${product.ref}-${categoryId}`,
        productId,
        categoryId,
      })),
    );

    await db.delete(reviews).where(eq(reviews.productId, productId));
    await db.insert(reviews).values(
      REVIEWERS.map((reviewer, index) => ({
        id: randomUUID(),
        productId,
        userId: null,
        customerId: null,
        rating: 5,
        title: reviewer.name,
        body: reviewer.body,
        isVerified: true,
        status: "approved",
        createdAt: new Date(createdAt.getTime() + (index + 1) * 60_000),
        updatedAt: now,
      })),
    );
    reviewsCount += REVIEWERS.length;
  }

  let settingsCount = 0;
  const settingsRecord = DEFAULT_SITE_SETTINGS as unknown as Record<
    string,
    unknown
  >;
  for (const [group, keys] of Object.entries(SETTING_GROUPS)) {
    for (const key of keys) {
      await db
        .insert(siteSettings)
        .values({
          id: `setting-${key}`,
          group,
          key,
          value: settingsRecord[key],
        })
        .onDuplicateKeyUpdate({
          set: {
            group,
            value: settingsRecord[key],
            updatedAt: now,
          },
        });
      settingsCount += 1;
    }
  }

  return {
    brandId,
    categoriesCount,
    productsCount: PRODUCTS.length,
    reviewsCount,
    settingsCount,
  };
}

const isCliEntry =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliEntry) {
  seedStorefront()
    .then((summary) => {
      logger.info("Storefront seed completed", summary);
      process.exit(0);
    })
    .catch((err: unknown) => {
      logger.error("Storefront seed failed", { error: String(err) });
      process.exit(1);
    });
}
