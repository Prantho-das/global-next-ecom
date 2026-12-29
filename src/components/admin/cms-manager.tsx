"use client";

import {
  ArrowDown,
  ArrowUp,
  CornerDownRight,
  ExternalLink,
  Eye,
  EyeOff,
  FolderTree,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Menu as MenuIcon,
  Plus,
  Save,
  Sliders,
  Trash2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import { SearchableSelect } from "@/components/ui/searchable-select";
import { saveSiteSettingsAction } from "@/modules/settings/actions";
import type {
  HomeSection,
  HomeSectionType,
  SiteSettingsConfig,
  StoreMenu,
  StoreMenuItem,
} from "@/modules/settings/queries";

export interface CmsLinkTarget {
  id: string;
  name: string;
  slug: string;
}

export interface CmsManagerProps {
  initialSettings: SiteSettingsConfig;
  categories?: readonly CmsLinkTarget[];
  brands?: readonly CmsLinkTarget[];
}

type CmsTab = "builder" | "menus" | "pdp";

const TABS: ReadonlyArray<{
  id: CmsTab;
  label: string;
  icon: typeof Layers;
}> = [
  { id: "builder", label: "Home Page Builder", icon: Layers },
  { id: "menus", label: "Navigation Menus", icon: MenuIcon },
  { id: "pdp", label: "Search Bar", icon: Sliders },
];

const SECTION_CATALOG: ReadonlyArray<{
  type: HomeSectionType;
  label: string;
}> = [
  { type: "yearly_promotions", label: "Yearly Event Promotions" },
  { type: "category_products", label: "Category Products Slider" },
  { type: "promo_banner", label: "Custom Promo Banner" },
  { type: "hero_banner", label: "Hero Banner & Side Cards" },
  { type: "category_grid", label: "Category Showcase Grid" },
  { type: "top_selling", label: "Top Selling Products" },
  { type: "featured_products", label: "Featured Products Slider" },
  { type: "trust_showcase", label: "Trust Showcase" },
  { type: "video_gallery", label: "Video Gallery" },
  { type: "campaign_bento", label: "Campaign Bento Grid" },
];

const INPUT_CLS =
  "w-full h-[34px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition";
const LABEL_CLS = "block text-xs font-semibold text-slate-600 mb-1";

function slugifyHandle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function updateMenuItemTree(
  items: StoreMenuItem[],
  targetId: string,
  updater: (item: StoreMenuItem) => StoreMenuItem,
): StoreMenuItem[] {
  return items.map((item) => {
    if (item.id === targetId) {
      return updater(item);
    }
    if (item.children.length > 0) {
      return {
        ...item,
        children: updateMenuItemTree(item.children, targetId, updater),
      };
    }
    return item;
  });
}

function removeMenuItemTree(
  items: StoreMenuItem[],
  targetId: string,
): StoreMenuItem[] {
  return items
    .filter((item) => item.id !== targetId)
    .map((item) =>
      item.children.length > 0
        ? { ...item, children: removeMenuItemTree(item.children, targetId) }
        : item,
    );
}

function addChildMenuItemTree(
  items: StoreMenuItem[],
  parentId: string,
  newChild: StoreMenuItem,
): StoreMenuItem[] {
  return items.map((item) => {
    if (item.id === parentId) {
      return { ...item, children: [...item.children, newChild] };
    }
    if (item.children.length > 0) {
      return {
        ...item,
        children: addChildMenuItemTree(item.children, parentId, newChild),
      };
    }
    return item;
  });
}

function moveMenuItemTree(
  items: StoreMenuItem[],
  targetId: string,
  dir: -1 | 1,
): StoreMenuItem[] {
  const idx = items.findIndex((i) => i.id === targetId);
  if (idx !== -1) {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return items;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    if (moved) copy.splice(nextIdx, 0, moved);
    return copy;
  }
  return items.map((item) =>
    item.children.length > 0
      ? { ...item, children: moveMenuItemTree(item.children, targetId, dir) }
      : item,
  );
}

function countAllItems(items: readonly StoreMenuItem[]): number {
  let total = 0;
  for (const item of items) {
    total += 1 + countAllItems(item.children);
  }
  return total;
}

export function CmsManager({
  initialSettings,
  categories = [],
  brands = [],
}: CmsManagerProps) {
  const router = useRouter();
  const [tab, setTab] = useState<CmsTab>("builder");
  const [cfg, setCfg] = useState<SiteSettingsConfig>(initialSettings);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    initialSettings.homeSections[0]?.id ?? "",
  );
  const [newSectionType, setNewSectionType] =
    useState<HomeSectionType>("category_products");
  const [selectedMenuId, setSelectedMenuId] = useState<string>(
    initialSettings.menus[0]?.id ?? "",
  );
  const [newMenuName, setNewMenuName] = useState("");
  const [creatingMenu, setCreatingMenu] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const linkPresetOptions = useMemo(() => {
    const base = [
      { value: "", label: "Custom URL..." },
      { value: "/", label: "Page: Home (/)" },
      { value: "/products", label: "Page: All Products (/products)" },
      { value: "/track", label: "Page: Track Order (/track)" },
      { value: "/cart", label: "Page: Cart (/cart)" },
      { value: "/checkout", label: "Page: Checkout (/checkout)" },
    ];
    const catOpts = categories.map((c) => ({
      value: `/category/${encodeURIComponent(c.slug)}`,
      label: `Category: ${c.name}`,
    }));
    const brandOpts = brands.map((b) => ({
      value: `/products?brand=${encodeURIComponent(b.slug)}`,
      label: `Brand: ${b.name}`,
    }));
    return [...base, ...catOpts, ...brandOpts];
  }, [categories, brands]);

  const categorySelectOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.slug,
        label: c.name,
      })),
    [categories],
  );

  const activeSection = useMemo(
    () =>
      cfg.homeSections.find((s) => s.id === selectedSectionId) ??
      cfg.homeSections[0] ??
      null,
    [cfg.homeSections, selectedSectionId],
  );

  const activeMenu = useMemo(
    () => cfg.menus.find((m) => m.id === selectedMenuId) ?? cfg.menus[0] ?? null,
    [cfg.menus, selectedMenuId],
  );

  function updateSection(
    sectionId: string,
    updater: (s: HomeSection) => HomeSection,
  ) {
    setCfg((prev) => ({
      ...prev,
      homeSections: prev.homeSections.map((s) =>
        s.id === sectionId ? updater(s) : s,
      ),
    }));
  }

  function moveSection(index: number, dir: -1 | 1) {
    const nextIndex = index + dir;
    if (nextIndex < 0 || nextIndex >= cfg.homeSections.length) return;
    const copy = [...cfg.homeSections];
    const [moved] = copy.splice(index, 1);
    if (moved) copy.splice(nextIndex, 0, moved);
    setCfg((prev) => ({ ...prev, homeSections: copy }));
  }

  function handleAddSection() {
    const meta = SECTION_CATALOG.find((c) => c.type === newSectionType);
    const id = `sec-${Date.now()}`;
    const next: HomeSection = {
      id,
      type: newSectionType,
      label: meta?.label ?? "New Section",
      enabled: true,
      title:
        newSectionType === "promo_banner"
          ? "Special Offer"
          : newSectionType === "yearly_promotions"
            ? "উৎসব ও বিশেষ অফার"
            : newSectionType === "category_products"
              ? (categories[0]?.name ?? "Category Products")
              : undefined,
      subtitle:
        newSectionType === "promo_banner"
          ? "Limited time deal on organic products"
          : newSectionType === "yearly_promotions"
            ? "চলমান স্পেশাল ইভেন্ট ও ডিসকাউন্ট কালেকশন"
            : undefined,
      categorySlug:
        newSectionType === "category_products"
          ? (categories[0]?.slug ?? "")
          : undefined,
      categorySlugs: newSectionType === "category_grid" ? [] : undefined,
      limit:
        newSectionType === "category_products" ||
        newSectionType === "top_selling" ||
        newSectionType === "featured_products"
          ? 8
          : undefined,
      image:
        newSectionType === "promo_banner"
          ? "/banners/behance-header-wide.jpg"
          : undefined,
      link: newSectionType === "promo_banner" ? "/products" : undefined,
      buttonText:
        newSectionType === "promo_banner" ? "এখনই দেখুন" : undefined,
    };
    setCfg((prev) => ({
      ...prev,
      homeSections: [...prev.homeSections, next],
    }));
    setSelectedSectionId(id);
  }

  function updateActiveMenu(updater: (menu: StoreMenu) => StoreMenu) {
    if (!activeMenu) return;
    setCfg((prev) => ({
      ...prev,
      menus: prev.menus.map((m) => (m.id === activeMenu.id ? updater(m) : m)),
    }));
  }

  async function uploadImage(
    e: ChangeEvent<HTMLInputElement>,
    key: string,
    onUrl: (url: string) => void,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setStatusMsg({
          ok: false,
          text: data.error ?? "Failed to upload image.",
        });
        return;
      }
      onUrl(data.url);
    } finally {
      setUploadingKey(null);
      e.target.value = "";
    }
  }

  async function handleSaveAll(e?: FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    const res = await saveSiteSettingsAction({
      group: "storefront",
      entries: {
        homeSections: cfg.homeSections,
        menus: cfg.menus,
        heroSlides: cfg.heroSlides,
        heroSideTop: cfg.heroSideTop,
        heroSideBottom: cfg.heroSideBottom,
        storeVideos: cfg.storeVideos,
        trustSection: cfg.trustSection,
        campaignBento: cfg.campaignBento,
        searchPlaceholder: cfg.searchPlaceholder,
        categorySectionTitle: cfg.categorySectionTitle,
        categorySectionSubtitle: cfg.categorySectionSubtitle,
        topSellingTitle: cfg.topSellingTitle,
        featuredSectionTitle: cfg.featuredSectionTitle,
        featuredSectionSubtitle: cfg.featuredSectionSubtitle,
        videoGalleryTitle: cfg.videoGalleryTitle,
      },
    });
    setSaving(false);
    if (!res.ok) {
      setStatusMsg({ ok: false, text: res.message });
      return;
    }
    setStatusMsg({
      ok: true,
      text: "CMS sections, navigation & settings published to storefront.",
    });
    router.refresh();
  }

  function handleCreateMenu() {
    const name = newMenuName.trim();
    if (!name) return;
    const handle = slugifyHandle(name) || `menu-${Date.now()}`;
    const next: StoreMenu = {
      id: `menu-${Date.now()}`,
      name,
      handle,
      items: [],
    };
    setCfg((prev) => ({ ...prev, menus: [...prev.menus, next] }));
    setSelectedMenuId(next.id);
    setNewMenuName("");
    setCreatingMenu(false);
  }

  function renderImageField(
    label: string,
    value: string,
    uploadKey: string,
    onChange: (url: string) => void,
  ) {
    return (
      <div className="space-y-1.5">
        <label className={LABEL_CLS}>{label}</label>
        <div className="flex gap-2 items-center">
          <div className="w-14 h-9 rounded border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
            {value ? (
              <img
                src={value}
                alt={label}
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon className="w-4 h-4 text-slate-300" />
            )}
          </div>
          <input
            type="text"
            className={INPUT_CLS}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <label className="h-[34px] px-2.5 bg-white border border-slate-200 hover:bg-slate-100 rounded flex items-center gap-1 cursor-pointer shrink-0 text-xs font-semibold text-slate-700">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingKey === uploadKey ? "..." : "Upload"}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void uploadImage(e, uploadKey, onChange)}
            />
          </label>
        </div>
      </div>
    );
  }

  function renderMenuItems(items: StoreMenuItem[], depth = 0) {
    return (
      <div
        className={
          depth > 0
            ? "pl-6 mt-2 space-y-2 border-l-2 border-indigo-100"
            : "space-y-2.5"
        }
      >
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="p-3 bg-white border border-slate-200/90 rounded-md shadow-2xs space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {depth > 0 && (
                  <CornerDownRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                )}
                <span className="text-xs font-bold text-slate-800 truncate">
                  {item.label || "Untitled Item"}
                </span>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-100 text-amber-800">
                    {item.badge}
                  </span>
                )}
                <span className="text-[11px] text-slate-400 truncate">
                  {item.url}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() =>
                    updateActiveMenu((m) => ({
                      ...m,
                      items: moveMenuItemTree(m.items, item.id, -1),
                    }))
                  }
                  className="p-1.5 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() =>
                    updateActiveMenu((m) => ({
                      ...m,
                      items: moveMenuItemTree(m.items, item.id, 1),
                    }))
                  }
                  className="p-1.5 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {depth < 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveMenu((m) => ({
                        ...m,
                        items: addChildMenuItemTree(m.items, item.id, {
                          id: `mi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          label: "Sub-item",
                          url: "/products",
                          children: [],
                        }),
                      }))
                    }
                    className="px-2 py-1 rounded text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Sub-item</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateActiveMenu((m) => ({
                      ...m,
                      items: removeMenuItemTree(m.items, item.id),
                    }))
                  }
                  className="p-1.5 rounded text-rose-600 hover:bg-rose-50"
                  title="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-3">
                <label className={LABEL_CLS}>Label</label>
                <input
                  type="text"
                  placeholder="Menu label"
                  className={INPUT_CLS}
                  value={item.label}
                  onChange={(e) =>
                    updateActiveMenu((m) => ({
                      ...m,
                      items: updateMenuItemTree(m.items, item.id, (cur) => ({
                        ...cur,
                        label: e.target.value,
                      })),
                    }))
                  }
                />
              </div>
              <div className="sm:col-span-4">
                <label className={LABEL_CLS}>Quick Link Picker</label>
                <SearchableSelect
                  value={
                    linkPresetOptions.some((o) => o.value === item.url)
                      ? item.url
                      : ""
                  }
                  onChange={(val) => {
                    if (!val) return;
                    const picked = linkPresetOptions.find(
                      (o) => o.value === val,
                    );
                    const cleanLabel = picked?.label.replace(
                      /^(Page|Category|Brand):\s*/i,
                      "",
                    );
                    updateActiveMenu((m) => ({
                      ...m,
                      items: updateMenuItemTree(m.items, item.id, (cur) => ({
                        ...cur,
                        url: val,
                        label:
                          cur.label === "New Link" || cur.label === "Sub-item"
                            ? (cleanLabel?.split(" (")[0] ?? cur.label)
                            : cur.label,
                      })),
                    }));
                  }}
                  options={linkPresetOptions}
                  placeholder="Pick page, category, brand..."
                />
              </div>
              <div className="sm:col-span-3">
                <label className={LABEL_CLS}>URL / Path</label>
                <input
                  type="text"
                  placeholder="/products"
                  className={INPUT_CLS}
                  value={item.url}
                  onChange={(e) =>
                    updateActiveMenu((m) => ({
                      ...m,
                      items: updateMenuItemTree(m.items, item.id, (cur) => ({
                        ...cur,
                        url: e.target.value,
                      })),
                    }))
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLS}>Badge</label>
                <input
                  type="text"
                  placeholder="Hot / New"
                  className={INPUT_CLS}
                  value={item.badge ?? ""}
                  onChange={(e) =>
                    updateActiveMenu((m) => ({
                      ...m,
                      items: updateMenuItemTree(m.items, item.id, (cur) => ({
                        ...cur,
                        badge: e.target.value,
                      })),
                    }))
                  }
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(item.openInNewTab)}
                onChange={(e) =>
                  updateActiveMenu((m) => ({
                    ...m,
                    items: updateMenuItemTree(m.items, item.id, (cur) => ({
                      ...cur,
                      openInNewTab: e.target.checked,
                    })),
                  }))
                }
              />
              <ExternalLink className="w-3 h-3 text-slate-400" />
              <span>Open in new tab</span>
            </label>

            {item.children.length > 0 && renderMenuItems(item.children, depth + 1)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200/80 rounded shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 m-0">
                Storefront Theme &amp; CMS
              </h1>
              <p className="text-xs text-slate-500 m-0">
                Shopify-style dynamic section builder, navigation menus &amp; storefront search
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAll()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded shadow-sm inline-flex items-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Publishing..." : "Publish Changes"}</span>
          </button>
        </div>

        <div className="px-4 flex items-center gap-6 border-b border-slate-200/80 overflow-x-auto bg-slate-50/50">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setStatusMsg(null);
                }}
                className={`py-3 border-b-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                  tab === t.id
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {statusMsg !== null && (
            <div
              role="status"
              className={`mb-4 p-3 rounded text-xs font-medium border ${
                statusMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {tab === "builder" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 space-y-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                  <div className="text-xs font-bold uppercase text-slate-600">
                    Home Page Sections ({cfg.homeSections.length})
                  </div>

                  <div className="space-y-1.5">
                    {cfg.homeSections.map((sec, idx) => {
                      const isActive = activeSection?.id === sec.id;
                      return (
                        <div
                          key={sec.id}
                          onClick={() => setSelectedSectionId(sec.id)}
                          className={`p-2 rounded border cursor-pointer flex items-center justify-between gap-2 transition ${
                            isActive
                              ? "bg-white border-indigo-500 shadow-2xs ring-1 ring-indigo-500/20"
                              : "bg-white/75 border-slate-200 hover:border-slate-300"
                          } ${!sec.enabled ? "opacity-60" : ""}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {sec.label}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">
                              {sec.type}
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(sec.id, (cur) => ({
                                  ...cur,
                                  enabled: !cur.enabled,
                                }))
                              }
                              className="p-1 rounded text-slate-500 hover:bg-slate-100"
                              title={sec.enabled ? "Hide section" : "Show section"}
                            >
                              {sec.enabled ? (
                                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSection(idx, -1)}
                              className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === cfg.homeSections.length - 1}
                              onClick={() => moveSection(idx, 1)}
                              className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = cfg.homeSections.filter(
                                  (s) => s.id !== sec.id,
                                );
                                setCfg((prev) => ({
                                  ...prev,
                                  homeSections: next,
                                }));
                                if (selectedSectionId === sec.id) {
                                  setSelectedSectionId(next[0]?.id ?? "");
                                }
                              }}
                              className="p-1 rounded text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <label className={LABEL_CLS}>Add New Section</label>
                    <div className="flex gap-2">
                      <SearchableSelect
                        value={newSectionType}
                        onChange={(val) =>
                          setNewSectionType(val as HomeSectionType)
                        }
                        className="flex-1"
                        options={SECTION_CATALOG.map((s) => ({
                          value: s.type,
                          label: s.label,
                        }))}
                      />
                      <button
                        type="button"
                        onClick={handleAddSection}
                        className="h-[34px] px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded inline-flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8">
                {activeSection === null ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded">
                    Select or add a section to customize it.
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {activeSection.label}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {activeSection.type}
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={activeSection.enabled}
                          onChange={(e) =>
                            updateSection(activeSection.id, (cur) => ({
                              ...cur,
                              enabled: e.target.checked,
                            }))
                          }
                        />
                        <span>Visible on Storefront</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLS}>Section Name (Admin)</label>
                        <input
                          type="text"
                          className={INPUT_CLS}
                          value={activeSection.label}
                          onChange={(e) =>
                            updateSection(activeSection.id, (cur) => ({
                              ...cur,
                              label: e.target.value,
                            }))
                          }
                        />
                      </div>

                      {(activeSection.type === "category_products" ||
                        activeSection.type === "top_selling" ||
                        activeSection.type === "featured_products") && (
                        <div>
                          <label className={LABEL_CLS}>Max Products</label>
                          <SearchableSelect
                            value={String(activeSection.limit ?? 8)}
                            onChange={(val) =>
                              updateSection(activeSection.id, (cur) => ({
                                ...cur,
                                limit: Number.parseInt(val, 10) || 8,
                              }))
                            }
                            options={[
                              { value: "4", label: "4 Products" },
                              { value: "8", label: "8 Products" },
                              { value: "12", label: "12 Products" },
                              { value: "16", label: "16 Products" },
                            ]}
                          />
                        </div>
                      )}
                    </div>

                    {activeSection.type === "category_products" && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white border border-slate-200 rounded">
                        <div className="sm:col-span-2">
                          <label className={LABEL_CLS}>
                            Select Category (Dynamic)
                          </label>
                          <SearchableSelect
                            value={activeSection.categorySlug ?? ""}
                            onChange={(val) => {
                              const cat = categories.find(
                                (c) => c.slug === val,
                              );
                              updateSection(activeSection.id, (cur) => ({
                                ...cur,
                                categorySlug: val,
                                categorySlugs: [],
                                title: cat?.name ?? cur.title,
                                label: cat
                                  ? `Category: ${cat.name}`
                                  : cur.label,
                              }));
                            }}
                            options={categorySelectOptions}
                            placeholder="Choose a category..."
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={LABEL_CLS}>
                            Include Extra Categories (optional)
                          </label>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {categories.map((cat) => {
                              const picked = (
                                activeSection.categorySlugs ?? []
                              ).includes(cat.slug);
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() =>
                                    updateSection(activeSection.id, (cur) => {
                                      const list = cur.categorySlugs ?? [];
                                      return {
                                        ...cur,
                                        categorySlugs: picked
                                          ? list.filter((s) => s !== cat.slug)
                                          : [...list, cat.slug],
                                      };
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded text-xs font-semibold border transition ${
                                    picked
                                      ? "bg-indigo-600 text-white border-indigo-600"
                                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                  }`}
                                >
                                  {cat.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Heading Title</label>
                          <input
                            type="text"
                            className={INPUT_CLS}
                            value={activeSection.title ?? ""}
                            onChange={(e) =>
                              updateSection(activeSection.id, (cur) => ({
                                ...cur,
                                title: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLS}>Subtitle</label>
                          <input
                            type="text"
                            className={INPUT_CLS}
                            value={activeSection.subtitle ?? ""}
                            onChange={(e) =>
                              updateSection(activeSection.id, (cur) => ({
                                ...cur,
                                subtitle: e.target.value,
                              }))
                            }
                          />
                        </div>
                      </div>
                    )}

                    {activeSection.type === "category_grid" && (
                      <div className="space-y-3 p-3 bg-white border border-slate-200 rounded">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLS}>Heading Title</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.title ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  title: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Subtitle</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.subtitle ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  subtitle: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <label className={LABEL_CLS}>
                            Select Categories to Show (leave empty for all)
                          </label>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {categories.map((cat) => {
                              const picked = (
                                activeSection.categorySlugs ?? []
                              ).includes(cat.slug);
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() =>
                                    updateSection(activeSection.id, (cur) => {
                                      const list = cur.categorySlugs ?? [];
                                      return {
                                        ...cur,
                                        categorySlugs: picked
                                          ? list.filter((s) => s !== cat.slug)
                                          : [...list, cat.slug],
                                      };
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded text-xs font-semibold border transition ${
                                    picked
                                      ? "bg-indigo-600 text-white border-indigo-600"
                                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                  }`}
                                >
                                  {cat.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {(activeSection.type === "top_selling" ||
                      activeSection.type === "featured_products" ||
                      activeSection.type === "yearly_promotions") && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white border border-slate-200 rounded">
                        <div>
                          <label className={LABEL_CLS}>Heading Title</label>
                          <input
                            type="text"
                            className={INPUT_CLS}
                            value={activeSection.title ?? ""}
                            onChange={(e) =>
                              updateSection(activeSection.id, (cur) => ({
                                ...cur,
                                title: e.target.value,
                              }))
                            }
                          />
                        </div>
                        {(activeSection.type === "featured_products" ||
                          activeSection.type === "yearly_promotions") && (
                          <div>
                            <label className={LABEL_CLS}>Subtitle</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.subtitle ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  subtitle: e.target.value,
                                }))
                              }
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {activeSection.type === "yearly_promotions" && (
                      <div className="space-y-3 p-3 bg-white border border-slate-200 rounded">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">
                            Yearly Events Display Controls
                          </span>
                          <a
                            href="/admin/events"
                            className="text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Manage Yearly Events &amp; Discounts →
                          </a>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className={LABEL_CLS}>Max Events</label>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              className={INPUT_CLS}
                              value={activeSection.limit ?? 4}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  limit: Math.max(
                                    1,
                                    Number.parseInt(e.target.value || "4", 10) || 4,
                                  ),
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>CTA Text</label>
                            <input
                              type="text"
                              placeholder="সব অফার দেখুন →"
                              className={INPUT_CLS}
                              value={activeSection.buttonText ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  buttonText: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Target Link</label>
                            <input
                              type="text"
                              placeholder="/products"
                              className={INPUT_CLS}
                              value={activeSection.link ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  link: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                        {renderImageField(
                          "Fallback Banner Image (used if event has no image)",
                          activeSection.image ?? "",
                          `${activeSection.id}-ev-img`,
                          (url) =>
                            updateSection(activeSection.id, (cur) => ({
                              ...cur,
                              image: url,
                            })),
                        )}
                      </div>
                    )}

                    {activeSection.type === "promo_banner" && (
                      <div className="space-y-3 p-3 bg-white border border-slate-200 rounded">
                        {renderImageField(
                          "Banner Image",
                          activeSection.image ?? "",
                          `${activeSection.id}-img`,
                          (url) =>
                            updateSection(activeSection.id, (cur) => ({
                              ...cur,
                              image: url,
                            })),
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLS}>Headline</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.title ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  title: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Subtitle</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.subtitle ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  subtitle: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Button Text</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.buttonText ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  buttonText: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Button Link</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={activeSection.link ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, (cur) => ({
                                  ...cur,
                                  link: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeSection.type === "hero_banner" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-slate-600">
                            Hero Slides ({cfg.heroSlides.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCfg((prev) => ({
                                ...prev,
                                heroSlides: [
                                  ...prev.heroSlides,
                                  {
                                    id: `slide-${Date.now()}`,
                                    img: "/banners/organic-food-1.jpg",
                                    alt: "New Banner",
                                    link: "/products",
                                  },
                                ],
                              }))
                            }
                            className="px-2.5 py-1 bg-indigo-600 text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Slide</span>
                          </button>
                        </div>

                        {cfg.heroSlides.map((slide, idx) => (
                          <div
                            key={slide.id}
                            className="p-3 bg-white border border-slate-200 rounded space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">
                                Slide #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setCfg({
                                    ...cfg,
                                    heroSlides: cfg.heroSlides.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  })
                                }
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {renderImageField(
                              "Slide Image",
                              slide.img,
                              slide.id,
                              (url) => {
                                const next = [...cfg.heroSlides];
                                next[idx] = { ...slide, img: url };
                                setCfg({ ...cfg, heroSlides: next });
                              },
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className={LABEL_CLS}>Alt Text</label>
                                <input
                                  type="text"
                                  className={INPUT_CLS}
                                  value={slide.alt}
                                  onChange={(e) => {
                                    const next = [...cfg.heroSlides];
                                    next[idx] = {
                                      ...slide,
                                      alt: e.target.value,
                                    };
                                    setCfg({ ...cfg, heroSlides: next });
                                  }}
                                />
                              </div>
                              <div>
                                <label className={LABEL_CLS}>Target Link</label>
                                <input
                                  type="text"
                                  className={INPUT_CLS}
                                  value={slide.link}
                                  onChange={(e) => {
                                    const next = [...cfg.heroSlides];
                                    next[idx] = {
                                      ...slide,
                                      link: e.target.value,
                                    };
                                    setCfg({ ...cfg, heroSlides: next });
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 bg-white border border-slate-200 rounded space-y-2">
                            {renderImageField(
                              "Side Banner (Top)",
                              cfg.heroSideTop.img,
                              "side-top",
                              (url) =>
                                setCfg({
                                  ...cfg,
                                  heroSideTop: { ...cfg.heroSideTop, img: url },
                                }),
                            )}
                            <input
                              type="text"
                              placeholder="Link"
                              className={INPUT_CLS}
                              value={cfg.heroSideTop.link}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  heroSideTop: {
                                    ...cfg.heroSideTop,
                                    link: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                          <div className="p-3 bg-white border border-slate-200 rounded space-y-2">
                            {renderImageField(
                              "Side Banner (Bottom)",
                              cfg.heroSideBottom.img,
                              "side-bottom",
                              (url) =>
                                setCfg({
                                  ...cfg,
                                  heroSideBottom: {
                                    ...cfg.heroSideBottom,
                                    img: url,
                                  },
                                }),
                            )}
                            <input
                              type="text"
                              placeholder="Link"
                              className={INPUT_CLS}
                              value={cfg.heroSideBottom.link}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  heroSideBottom: {
                                    ...cfg.heroSideBottom,
                                    link: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeSection.type === "trust_showcase" && (
                      <div className="p-3 bg-white border border-slate-200 rounded space-y-3">
                        {renderImageField(
                          "Trust Center Image",
                          cfg.trustSection.image,
                          "trust-img",
                          (url) =>
                            setCfg({
                              ...cfg,
                              trustSection: {
                                ...cfg.trustSection,
                                image: url,
                              },
                            }),
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLS}>Badge</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={cfg.trustSection.badge}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  trustSection: {
                                    ...cfg.trustSection,
                                    badge: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Title</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={cfg.trustSection.title}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  trustSection: {
                                    ...cfg.trustSection,
                                    title: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className={LABEL_CLS}>Subtitle</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={cfg.trustSection.subtitle}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  trustSection: {
                                    ...cfg.trustSection,
                                    subtitle: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeSection.type === "video_gallery" && (
                      <div className="space-y-3">
                        <div className="p-3 bg-white border border-slate-200 rounded space-y-2">
                          <label className={LABEL_CLS}>
                            Video Gallery Heading
                          </label>
                          <input
                            type="text"
                            className={INPUT_CLS}
                            value={activeSection.title ?? cfg.videoGalleryTitle}
                            onChange={(e) =>
                              updateSection(activeSection.id, (cur) => ({
                                ...cur,
                                title: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-slate-600">
                            Videos ({cfg.storeVideos.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCfg((prev) => ({
                                ...prev,
                                storeVideos: [
                                  ...prev.storeVideos,
                                  {
                                    id: `vid-${Date.now()}`,
                                    title: "New Video",
                                    category: "Video",
                                    date: "",
                                    duration: "03:00",
                                    thumbnail: "/videos/video-1.jpg",
                                    youtubeId: "6P5pSpUps6A",
                                  },
                                ],
                              }))
                            }
                            className="px-2.5 py-1 bg-indigo-600 text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Video</span>
                          </button>
                        </div>
                        {cfg.storeVideos.map((vid, idx) => (
                          <div
                            key={vid.id}
                            className="p-3 bg-white border border-slate-200 rounded space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">
                                {vid.title || `Video #${idx + 1}`}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setCfg({
                                    ...cfg,
                                    storeVideos: cfg.storeVideos.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  })
                                }
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {renderImageField(
                              "Thumbnail",
                              vid.thumbnail,
                              vid.id,
                              (url) => {
                                const next = [...cfg.storeVideos];
                                next[idx] = { ...vid, thumbnail: url };
                                setCfg({ ...cfg, storeVideos: next });
                              },
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Title"
                                className={INPUT_CLS}
                                value={vid.title}
                                onChange={(e) => {
                                  const next = [...cfg.storeVideos];
                                  next[idx] = { ...vid, title: e.target.value };
                                  setCfg({ ...cfg, storeVideos: next });
                                }}
                              />
                              <input
                                type="text"
                                placeholder="YouTube ID"
                                className={INPUT_CLS}
                                value={vid.youtubeId}
                                onChange={(e) => {
                                  const next = [...cfg.storeVideos];
                                  next[idx] = {
                                    ...vid,
                                    youtubeId: e.target.value,
                                  };
                                  setCfg({ ...cfg, storeVideos: next });
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeSection.type === "campaign_bento" && (
                      <div className="p-3 bg-white border border-slate-200 rounded space-y-3">
                        {renderImageField(
                          "Main Campaign Image",
                          cfg.campaignBento.mainImg,
                          "bento-main",
                          (url) =>
                            setCfg({
                              ...cfg,
                              campaignBento: {
                                ...cfg.campaignBento,
                                mainImg: url,
                              },
                            }),
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLS}>Main Title</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={cfg.campaignBento.mainTitle}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  campaignBento: {
                                    ...cfg.campaignBento,
                                    mainTitle: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                          <div>
                            <label className={LABEL_CLS}>Main Subtitle</label>
                            <input
                              type="text"
                              className={INPUT_CLS}
                              value={cfg.campaignBento.mainSubtitle}
                              onChange={(e) =>
                                setCfg({
                                  ...cfg,
                                  campaignBento: {
                                    ...cfg.campaignBento,
                                    mainSubtitle: e.target.value,
                                  },
                                })
                              }
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {renderImageField(
                            "Left Promo Image",
                            cfg.campaignBento.leftImg,
                            "bento-left",
                            (url) =>
                              setCfg({
                                ...cfg,
                                campaignBento: {
                                  ...cfg.campaignBento,
                                  leftImg: url,
                                },
                              }),
                          )}
                          {renderImageField(
                            "Right Promo Image",
                            cfg.campaignBento.rightImg,
                            "bento-right",
                            (url) =>
                              setCfg({
                                ...cfg,
                                campaignBento: {
                                  ...cfg.campaignBento,
                                  rightImg: url,
                                },
                              }),
                          )}
                        </div>
                        {renderImageField(
                          "Delivery Card Image",
                          cfg.campaignBento.deliveryImg,
                          "bento-delivery",
                          (url) =>
                            setCfg({
                              ...cfg,
                              campaignBento: {
                                ...cfg.campaignBento,
                                deliveryImg: url,
                              },
                            }),
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "menus" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 space-y-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-600">
                      <FolderTree className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Menus ({cfg.menus.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreatingMenu((p) => !p)}
                      className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold rounded inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Menu</span>
                    </button>
                  </div>

                  {creatingMenu && (
                    <div className="p-2.5 bg-white border border-indigo-200 rounded space-y-2">
                      <input
                        type="text"
                        placeholder="e.g. Top Bar Menu"
                        className={INPUT_CLS}
                        value={newMenuName}
                        onChange={(e) => setNewMenuName(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCreateMenu}
                          className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded flex-1"
                        >
                          Create
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreatingMenu(false)}
                          className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {cfg.menus.map((menu) => {
                      const isActive = activeMenu?.id === menu.id;
                      const isSystem =
                        menu.handle === "main-menu" ||
                        menu.handle === "footer-menu";
                      return (
                        <div
                          key={menu.id}
                          onClick={() => setSelectedMenuId(menu.id)}
                          className={`p-2.5 rounded border cursor-pointer flex items-center justify-between gap-2 transition ${
                            isActive
                              ? "bg-white border-indigo-500 shadow-2xs ring-1 ring-indigo-500/20"
                              : "bg-white/70 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {menu.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              {menu.handle} • {countAllItems(menu.items)} items
                            </div>
                          </div>
                          {!isSystem && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCfg((prev) => {
                                  const nextMenus = prev.menus.filter(
                                    (m) => m.id !== menu.id,
                                  );
                                  if (selectedMenuId === menu.id) {
                                    setSelectedMenuId(nextMenus[0]?.id ?? "");
                                  }
                                  return { ...prev, menus: nextMenus };
                                });
                              }}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                              title="Delete menu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8">
                {activeMenu === null ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded">
                    Select or create a menu to edit its navigation items.
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-200">
                      <div>
                        <label className={LABEL_CLS}>Menu Title</label>
                        <input
                          type="text"
                          className={INPUT_CLS}
                          value={activeMenu.name}
                          onChange={(e) =>
                            updateActiveMenu((m) => ({
                              ...m,
                              name: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLS}>Handle (Slug)</label>
                        <input
                          type="text"
                          disabled={
                            activeMenu.handle === "main-menu" ||
                            activeMenu.handle === "footer-menu"
                          }
                          className={`${INPUT_CLS} font-mono disabled:opacity-60`}
                          value={activeMenu.handle}
                          onChange={(e) =>
                            updateActiveMenu((m) => ({
                              ...m,
                              handle: slugifyHandle(e.target.value),
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold uppercase text-slate-600">
                        Menu Items ({countAllItems(activeMenu.items)})
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveMenu((m) => ({
                            ...m,
                            items: [
                              ...m.items,
                              {
                                id: `mi-${Date.now()}`,
                                label: "New Link",
                                url: "/products",
                                children: [],
                              },
                            ],
                          }))
                        }
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Menu Item</span>
                      </button>
                    </div>

                    {activeMenu.items.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 bg-white border border-dashed border-slate-200 rounded">
                        No items in this menu yet. Click &ldquo;Add Menu Item&rdquo; to begin.
                      </div>
                    ) : (
                      renderMenuItems(activeMenu.items)
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "pdp" && (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLS}>Storefront Search Placeholder</label>
                <input
                  type="text"
                  className={INPUT_CLS}
                  value={cfg.searchPlaceholder}
                  onChange={(e) =>
                    setCfg({ ...cfg, searchPlaceholder: e.target.value })
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
