import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./supabase/public";
import { trNormalize } from "./slug";
import { DEFAULT_CAMPAIGN, DEFAULT_PRICING, type Pattern } from "./pricing";
import type { Banner, CatalogQuery, Category, Product, ProductCardData, Review, ReviewStats, Settings, VehicleBrand } from "./types";

export const TAGS = { catalog: "catalog", home: "home", settings: "settings", reviews: "reviews" } as const;
export const PAGE_SIZE = 24;

const CARD_SELECT =
  "id, slug, name, price, compare_at_price, stock, is_bestseller, created_at, custom_price, mat_types, product_images(url, alt, width, height, sort, kind, color, mat_type)";

type CardRow = Omit<ProductCardData, "image"> & { product_images: ProductCardData["image"][] | null };

function toCard(r: CardRow): ProductCardData {
  const imgs = (r.product_images ?? []).filter(Boolean) as NonNullable<ProductCardData["image"]>[];
  imgs.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  // Kart görseli: ilk paspas görseli; yalnızca araç fotoğrafı varsa yer tutucu gösterilir.
  const cover = (imgs as (typeof imgs[number] & { kind?: string })[]).find((i) => i.kind !== "arac" && !i.color && !i.mat_type);
  const { product_images: _ignored, ...rest } = r;
  void _ignored;
  return { ...rest, price: Number(rest.price), compare_at_price: rest.compare_at_price ? Number(rest.compare_at_price) : null, custom_price: rest.custom_price != null ? Number(rest.custom_price) : null, image: cover ? { url: cover.url, alt: cover.alt, width: cover.width, height: cover.height, sort: cover.sort } : null };
}

const DEFAULT_SETTINGS: Settings = {
  announcement: { enabled: false, text: "" },
  contact: { whatsapp: "905393398099", phone: "+90 539 339 8099", email: "erzicar@gmail.com", address: "", hours: "" },
  social: {},
  advantages: [],
  videos: [],
  pricing: DEFAULT_PRICING,
  campaign: DEFAULT_CAMPAIGN,
};

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings);
  const db = publicClient();
  if (!db) return DEFAULT_SETTINGS;
  const { data } = await db.from("site_settings").select("key, value");
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const row of data ?? []) out[row.key] = row.value;
  // Ön işleme (prerender) için zaman damgası; tarayıcıda canlı saat kullanılır.
  out.cached_at = Date.now();
  return out as Settings;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return [];
  const { data } = await db
    .from("categories")
    .select("id, parent_id, slug, name, description, image_url, sort, is_active, products(count)")
    .eq("is_active", true)
    .order("sort");
  const rows = (data ?? []).map((c) => {
    const { products, ...rest } = c as typeof c & { products: { count: number }[] };
    return { ...rest, product_count: products?.[0]?.count ?? 0 } as Category;
  });
  // Üst kategorinin sayısına alt kategorileri ekle
  for (const c of rows) {
    if (!c.parent_id) c.product_count = (c.product_count ?? 0) + rows.filter((x) => x.parent_id === c.id).reduce((s, x) => s + (x.product_count ?? 0), 0);
  }
  return rows;
}

export async function getVehicleTree(): Promise<VehicleBrand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return [];
  const [{ data: brands }, { data: fits }] = await Promise.all([
    db.from("vehicle_brands").select("id, slug, name, vehicle_models(id, slug, name)").order("name"),
    db.from("product_fitments").select("model_id, year_from, year_to, products!inner(is_active)").eq("products.is_active", true),
  ]);
  const thisYear = new Date().getFullYear();
  const years = new Map<string, Set<number>>();
  const active = new Set<string>();
  for (const f of fits ?? []) {
    active.add(f.model_id);
    const set = years.get(f.model_id) ?? new Set<number>();
    if (f.year_from || f.year_to) {
      const from = f.year_from ?? f.year_to!;
      const to = f.year_to ?? thisYear;
      for (let y = from; y <= Math.min(to, thisYear + 1); y++) set.add(y);
    }
    years.set(f.model_id, set);
  }
  return (brands ?? [])
    .map((b) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      models: (b.vehicle_models ?? [])
        .filter((m) => active.has(m.id))
        .map((m) => ({ ...m, years: [...(years.get(m.id) ?? [])].sort((a, z) => z - a) }))
        .sort((a, z) => a.name.localeCompare(z.name, "tr", { numeric: true })),
    }))
    .filter((b) => b.models.length > 0)
    .sort((a, z) => a.name.localeCompare(z.name, "tr"));
}

export async function getBanners(): Promise<Banner[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.home);
  const db = publicClient();
  if (!db) return [];
  const { data } = await db.from("banners").select("*").eq("is_active", true).order("sort");
  return (data ?? []) as Banner[];
}

type Shelf = "sale" | "bestseller" | "new" | "featured";

export async function getShelf(kind: Shelf, limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return [];
  let q = db.from("products").select(CARD_SELECT).eq("is_active", true).limit(limit);
  if (kind === "sale") q = q.not("compare_at_price", "is", null).order("updated_at", { ascending: false });
  if (kind === "bestseller") q = q.eq("is_bestseller", true).order("sort");
  if (kind === "featured") q = q.eq("is_featured", true).order("sort");
  if (kind === "new") q = q.order("created_at", { ascending: false }).order("sort", { ascending: false });
  const { data } = await q;
  return ((data ?? []) as unknown as CardRow[]).map(toCard);
}

export async function getCatalog(query: CatalogQuery) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  const empty = { items: [] as ProductCardData[], total: 0, page: 1, pages: 0 };
  if (!db) return empty;

  const page = Math.max(1, Number(query.sayfa) || 1);
  let q = db.from("products").select(CARD_SELECT, { count: "exact" }).eq("is_active", true);

  // Kategori (alt kategorileri dahil)
  if (query.kategori) {
    const cats = await getCategories();
    const root = cats.find((c) => c.slug === query.kategori);
    if (!root) return empty;
    const ids = [root.id, ...cats.filter((c) => c.parent_id === root.id).map((c) => c.id)];
    q = q.in("category_id", ids);
  }

  // Araç uyumluluğu
  if (query.marka) {
    const tree = await getVehicleTree();
    const brand = tree.find((b) => b.slug === query.marka);
    if (!brand) return empty;
    const models = query.model ? brand.models.filter((m) => m.slug === query.model) : brand.models;
    if (!models.length) return empty;
    const { data: fits } = await db
      .from("product_fitments")
      .select("product_id, year_from, year_to")
      .in("model_id", models.map((m) => m.id));
    const y = Number(query.yil);
    const matches = (fits ?? []).filter((f) => !y || ((f.year_from == null || f.year_from <= y) && (f.year_to == null || f.year_to >= y)));
    const ids = [...new Set(matches.map((f) => f.product_id))];
    if (!ids.length) return empty;
    q = q.in("id", ids);
  }

  if (query.q) {
    for (const token of trNormalize(query.q).split(/\s+/).filter(Boolean).slice(0, 6)) {
      q = q.ilike("search_text", `%${token.replace(/[%_,()]/g, "")}%`);
    }
  }
  const min = Number(query.min);
  const max = Number(query.max);
  if (min > 0) q = q.gte("price", min);
  if (max > 0) q = q.lte("price", max);
  if (query.indirim === "1") q = q.not("compare_at_price", "is", null);
  if (query.stok === "1") q = q.or("stock.is.null,stock.gt.0");
  // Koleksiyonlar (desen / renk / topukluk / paspas tipi)
  if (query.desen && ["cizgili", "diamond", "pirinc", "parlak"].includes(query.desen)) q = q.eq("pattern", query.desen);
  if (query.renk === "bej") q = q.contains("colors", ["bej"]);
  if (query.topuk === "metal") q = q.or("heels.cs.{metal},mat_types.cs.{halili}");
  if (query.tip === "halili") q = q.contains("mat_types", ["halili"]);

  switch (query.sirala) {
    case "fiyat-artan":
      q = q.order("price").order("sort");
      break;
    case "fiyat-azalan":
      q = q.order("price", { ascending: false }).order("sort");
      break;
    case "yeni":
      q = q.order("created_at", { ascending: false });
      break;
    case "ad":
      q = q.order("name");
      break;
    default:
      q = q.order("is_featured", { ascending: false }).order("sort");
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await q.range(from, from + PAGE_SIZE - 1);
  const total = count ?? 0;
  return { items: ((data ?? []) as unknown as CardRow[]).map(toCard), total, page, pages: Math.ceil(total / PAGE_SIZE) };
}

export async function searchSuggestions(term: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.catalog);
  const res = await getCatalog({ q: term, sayfa: "1" });
  return res.items.slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, price: p.price, image: p.image }));
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return null;
  const { data } = await db
    .from("products")
    .select(
      `id, slug, name, price, compare_at_price, stock, is_bestseller, created_at, updated_at, short_description, description, sku, video_url, specs, seo_title, seo_description, pattern, colors, heels, mat_types, custom_price,
       category:categories(id, slug, name, parent_id),
       images:product_images(id, url, alt, width, height, sort, kind, color, mat_type),
       variants:product_variants(id, name, color_hex, price, stock, sort, is_active),
       fitments:product_fitments(id, year_from, year_to, model:vehicle_models(id, name, slug, brand:vehicle_brands(id, name, slug)))`
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (!data) return null;
  const p = data as unknown as Product;
  p.images = [...(p.images ?? [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  p.variants = [...(p.variants ?? [])].filter((v) => v.is_active).sort((a, b) => a.sort - b.sort);
  p.price = Number(p.price);
  p.compare_at_price = null;
  p.custom_price = p.custom_price != null ? Number(p.custom_price) : null;
  p.siblings = await getSiblings(p);
  return p;
}

export async function getProductSlugByLegacy(legacy: string): Promise<string | null> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.from("products").select("slug").contains("legacy_slugs", [legacy.normalize("NFC")]).limit(1).maybeSingle();
  return data?.slug ?? null;
}

export async function getRelated(product: Product, limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return [];
  const out: ProductCardData[] = [];
  // 1) Aynı araca uyan diğer ürünler  2) Aynı kategoriden ürünler
  const modelIds = product.fitments.map((f) => f.model.id);
  if (modelIds.length) {
    const { data: fits } = await db.from("product_fitments").select("product_id").in("model_id", modelIds).neq("product_id", product.id).limit(limit);
    const ids = [...new Set((fits ?? []).map((f) => f.product_id))];
    if (ids.length) {
      const { data } = await db.from("products").select(CARD_SELECT).eq("is_active", true).in("id", ids).limit(limit);
      out.push(...((data ?? []) as unknown as CardRow[]).map(toCard));
    }
  }
  if (out.length < limit && product.category) {
    const brandName = product.fitments[0]?.model.brand.name;
    let q = db.from("products").select(CARD_SELECT).eq("is_active", true).eq("category_id", product.category.id).neq("id", product.id).order("sort").limit(limit * 2);
    if (brandName) q = q.ilike("search_text", `%${trNormalize(brandName)}%`);
    const { data } = await q;
    let rows = ((data ?? []) as unknown as CardRow[]).map(toCard);
    if (rows.length < limit - out.length) {
      const { data: more } = await db.from("products").select(CARD_SELECT).eq("is_active", true).eq("category_id", product.category.id).neq("id", product.id).order("sort").limit(limit);
      rows = rows.concat(((more ?? []) as unknown as CardRow[]).map(toCard));
    }
    for (const r of rows) if (out.length < limit && !out.some((o) => o.id === r.id)) out.push(r);
  }
  return out.slice(0, limit);
}

export async function getReviews(productId?: string, limit = 6): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.reviews);
  const db = publicClient();
  if (!db) return [];
  let q = db.from("reviews").select("id, author_name, rating, comment, created_at, verified_purchase, photo_url, product:products(slug, name)").eq("is_approved", true).order("created_at", { ascending: false }).limit(limit);
  if (productId) q = q.eq("product_id", productId);
  const { data } = await q;
  return (data ?? []) as unknown as Review[];
}

const NO_STATS: ReviewStats = { count: 0, average: 0, dist: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
/** Yalnızca onaylı yorumlardan puan özeti (ortalama, toplam, yıldız dağılımı). */
export async function getReviewStats(productId: string): Promise<ReviewStats> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.reviews);
  const db = publicClient();
  if (!db) return NO_STATS;
  const { data } = await db.rpc("review_stats", { p_product: productId });
  if (!data) return NO_STATS;
  const d = data as { count: number; average: number | string; dist: ReviewStats["dist"] };
  return { count: Number(d.count) || 0, average: Number(d.average) || 0, dist: d.dist };
}

/** Favoriler sayfası için: verilen kimliklerdeki yayındaki ürünler (en fazla 300). */
export async function getCardsByIds(ids: string[]): Promise<ProductCardData[]> {
  const db = publicClient();
  const clean = ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i)).slice(0, 300);
  if (!db || !clean.length) return [];
  const { data } = await db.from("products").select(CARD_SELECT).eq("is_active", true).in("id", clean);
  const rows = ((data ?? []) as unknown as CardRow[]).map(toCard);
  return clean.map((id) => rows.find((r) => r.id === id)).filter((r): r is ProductCardData => !!r);
}

export async function getAllProductSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return [];
  const { data } = await db.from("products").select("slug, updated_at").eq("is_active", true).limit(5000);
  return data ?? [];
}

/** Aynı araç ve aynı yıllar için diğer desendeki aktif ürünler (ürün detayında desen seçimi). */
async function getSiblings(p: Product): Promise<Product["siblings"]> {
  const db = publicClient();
  if (!db || !p.pattern || !p.fitments.length) return [];
  const f = p.fitments[0];
  let q = db
    .from("product_fitments")
    .select("year_from, year_to, products!inner(slug, pattern, is_active)")
    .eq("model_id", f.model.id)
    .eq("products.is_active", true)
    .neq("product_id", p.id);
  q = f.year_from == null ? q.is("year_from", null) : q.eq("year_from", f.year_from);
  q = f.year_to == null ? q.is("year_to", null) : q.eq("year_to", f.year_to);
  const { data } = await q;
  const out: Product["siblings"] = [];
  for (const r of (data ?? []) as unknown as { products: { slug: string; pattern: Pattern | null } }[]) {
    const s = r.products;
    if (s?.pattern && s.pattern !== p.pattern && !out.some((o) => o.pattern === s.pattern)) out.push({ slug: s.slug, pattern: s.pattern });
  }
  return out;
}

export type Collection = { key: string; title: string; href: string; count: number; image: string | null };

/** Ana sayfa koleksiyonları; boş olanlar döndürülmez. Görseller mevcut gerçek ürün fotoğraflarıdır. */
export async function getCollections(): Promise<Collection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const db = publicClient();
  if (!db) return [];
  const defs: { key: string; title: string; href: string; filter: (q: any) => any; image?: string | null }[] = [ // eslint-disable-line @typescript-eslint/no-explicit-any
    { key: "diamond", title: "Diamond", href: "/urunler?desen=diamond", filter: (q) => q.eq("pattern", "diamond") },
    { key: "cizgili", title: "Çizgili", href: "/urunler?desen=cizgili", filter: (q) => q.eq("pattern", "cizgili") },
    { key: "pirinc", title: "Pirinç Desen", href: "/urunler?desen=pirinc", filter: (q) => q.eq("pattern", "pirinc") },
    { key: "parlak", title: "Parlak", href: "/urunler?desen=parlak", filter: (q) => q.eq("pattern", "parlak") },
    { key: "metal", title: "Metal Topuklu", href: "/urunler?topuk=metal", filter: (q) => q.or("heels.cs.{metal},mat_types.cs.{halili}"), image: "/images/siyah-metal-topukluk.webp" },
    { key: "halili", title: "Halılı", href: "/urunler?tip=halili", filter: (q) => q.contains("mat_types", ["halili"]), image: null },
    { key: "bej", title: "Bej Koleksiyonu", href: "/urunler?renk=bej", filter: (q) => q.contains("colors", ["bej"]), image: "/images/bej-8d-paspas-seti.webp" },
  ];
  const res = await Promise.all(
    defs.map(async (d) => {
      const { data, count } = await d.filter(db.from("products").select("product_images(url, sort, kind, color, mat_type)", { count: "exact" }).eq("is_active", true)).limit(12);
      let image = d.image;
      if (image === undefined) {
        for (const row of (data ?? []) as { product_images: { url: string; sort: number; kind: string; color: string | null; mat_type: string | null }[] }[]) {
          const img = [...row.product_images].sort((a, b) => a.sort - b.sort).find((i) => i.kind !== "arac" && !i.color && !i.mat_type);
          if (img) { image = img.url; break; }
        }
      }
      return { key: d.key, title: d.title, href: d.href, count: count ?? 0, image: image ?? null };
    })
  );
  return res.filter((c) => c.count > 0);
}
