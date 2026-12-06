"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { TAGS } from "@/lib/data";
import { slugify } from "@/lib/slug";

type R<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: string }).message) : "İşlem başarısız" });
const num = (v: unknown) => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));

function refreshCatalog() {
  updateTag(TAGS.catalog);
}

// ───────────── Oturum ─────────────
export async function signOut() {
  const { db } = await requireAdmin();
  await db.auth.signOut();
  redirect("/admin/giris");
}

// ───────────── Ürün ─────────────
export type ProductPayload = {
  id?: string;
  name: string;
  slug?: string;
  short_description?: string;
  description?: string;
  category_id?: string | null;
  price: number | string;
  compare_at_price?: number | string | null;
  stock?: number | string | null;
  sku?: string;
  is_active: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  video_url?: string;
  seo_title?: string;
  seo_description?: string;
  sort?: number | string;
  specs: { label: string; value: string }[];
  images: { id?: string; url: string; alt?: string | null; width?: number | null; height?: number | null; kind?: "paspas" | "arac" }[];
  variants: { id?: string; name: string; color_hex?: string | null; price?: number | string | null; stock?: number | string | null; is_active?: boolean }[];
  fitments: { brand: string; model: string; year_from?: number | string | null; year_to?: number | string | null }[];
};

async function ensureModel(db: Awaited<ReturnType<typeof requireAdmin>>["db"], brandName: string, modelName: string) {
  const bslug = slugify(brandName);
  const mslug = slugify(modelName);
  let { data: brand } = await db.from("vehicle_brands").select("id").eq("slug", bslug).maybeSingle();
  if (!brand) {
    const ins = await db.from("vehicle_brands").insert({ slug: bslug, name: brandName.trim() }).select("id").single();
    if (ins.error) throw ins.error;
    brand = ins.data;
  }
  let { data: model } = await db.from("vehicle_models").select("id").eq("brand_id", brand.id).eq("slug", mslug).maybeSingle();
  if (!model) {
    const ins = await db.from("vehicle_models").insert({ brand_id: brand.id, slug: mslug, name: modelName.trim() }).select("id").single();
    if (ins.error) throw ins.error;
    model = ins.data;
  }
  return model.id as string;
}

async function uniqueSlug(db: Awaited<ReturnType<typeof requireAdmin>>["db"], base: string, id?: string) {
  let slug = base || "urun";
  for (let i = 2; i < 50; i++) {
    let q = db.from("products").select("id").eq("slug", slug);
    if (id) q = q.neq("id", id);
    const { data } = await q.maybeSingle();
    if (!data) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

export async function saveProduct(p: ProductPayload): Promise<R<{ id: string }>> {
  try {
    const { db } = await requireAdmin();
    if (!p.name?.trim()) return { ok: false, error: "Ürün adı gerekli" };
    const price = num(p.price);
    if (price === null || price < 0) return { ok: false, error: "Geçerli bir fiyat girin" };
    const compare = num(p.compare_at_price);
    if (compare !== null && compare <= price) return { ok: false, error: "İndirimsiz fiyat, satış fiyatından yüksek olmalı (veya boş bırakın)" };
    if (p.is_active && price <= 0) return { ok: false, error: "Fiyatı girilmemiş ürün yayına alınamaz. Önce fiyat girin." };
    const slug = await uniqueSlug(db, slugify(p.slug?.trim() || p.name), p.id);
    const row = {
      name: p.name.trim(),
      slug,
      short_description: p.short_description?.trim() || null,
      description: p.description?.trim() || null,
      category_id: p.category_id || null,
      price,
      compare_at_price: compare,
      stock: num(p.stock),
      sku: p.sku?.trim() || null,
      is_active: p.is_active,
      is_featured: p.is_featured,
      is_bestseller: p.is_bestseller,
      video_url: p.video_url?.trim() || null,
      seo_title: p.seo_title?.trim() || null,
      seo_description: p.seo_description?.trim() || null,
      sort: num(p.sort) ?? 0,
      specs: p.specs.filter((s) => s.label.trim() && s.value.trim()),
    };
    let id = p.id;
    if (id) {
      const { error } = await db.from("products").update(row).eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await db.from("products").insert(row).select("id").single();
      if (error) throw error;
      id = data.id as string;
    }

    // Görseller
    const keepImg = p.images.filter((i) => i.id).map((i) => i.id!);
    let del = db.from("product_images").delete().eq("product_id", id);
    if (keepImg.length) del = del.not("id", "in", `(${keepImg.join(",")})`);
    await del;
    for (const [sort, img] of p.images.entries()) {
      const data = { product_id: id, url: img.url, alt: img.alt || null, width: img.width ?? null, height: img.height ?? null, sort, kind: img.kind === "arac" ? "arac" : "paspas" };
      const { error } = img.id ? await db.from("product_images").update(data).eq("id", img.id) : await db.from("product_images").insert(data);
      if (error) throw error;
    }

    // Varyasyonlar
    const keepVar = p.variants.filter((v) => v.id).map((v) => v.id!);
    let delV = db.from("product_variants").delete().eq("product_id", id);
    if (keepVar.length) delV = delV.not("id", "in", `(${keepVar.join(",")})`);
    await delV;
    for (const [sort, v] of p.variants.entries()) {
      if (!v.name.trim()) continue;
      const data = { product_id: id, name: v.name.trim(), color_hex: v.color_hex || null, price: num(v.price), stock: num(v.stock), is_active: v.is_active ?? true, sort };
      const { error } = v.id ? await db.from("product_variants").update(data).eq("id", v.id) : await db.from("product_variants").insert(data);
      if (error) throw error;
    }

    // Araç uyumluluğu
    await db.from("product_fitments").delete().eq("product_id", id);
    for (const f of p.fitments) {
      if (!f.brand.trim() || !f.model.trim()) continue;
      const model_id = await ensureModel(db, f.brand, f.model);
      const { error } = await db.from("product_fitments").insert({ product_id: id, model_id, year_from: num(f.year_from), year_to: num(f.year_to) });
      if (error && error.code !== "23505") throw error;
    }

    refreshCatalog();
    return { ok: true, data: { id: id! } };
  } catch (e) {
    return fail(e);
  }
}

export async function setProductsActive(ids: string[], active: boolean): Promise<R> {
  try {
    const { db } = await requireAdmin();
    if (active) {
      const { count } = await db.from("products").select("id", { count: "exact", head: true }).in("id", ids).lte("price", 0);
      if (count) return { ok: false, error: `${count} ürünün fiyatı girilmemiş; fiyat girmeden yayına alınamaz.` };
    }
    const { error } = await db.from("products").update({ is_active: active }).in("id", ids);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProducts(ids: string[]): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("products").delete().in("id", ids);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function quickUpdateProduct(id: string, patch: { price?: number; stock?: number | null; compare_at_price?: number | null }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("products").update(patch).eq("id", id);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Kampanya (toplu indirim) ─────────────
export async function applyDiscount(input: { scope: "all" | "category" | "ids"; categoryId?: string; ids?: string[]; percent: number }): Promise<R<{ count: number }>> {
  try {
    const { db } = await requireAdmin();
    const pct = Number(input.percent);
    if (!(pct > 0 && pct < 90)) return { ok: false, error: "İndirim oranı 1–89 arasında olmalı" };
    let q = db.from("products").select("id, price, compare_at_price");
    if (input.scope === "category" && input.categoryId) {
      const { data: kids } = await db.from("categories").select("id").eq("parent_id", input.categoryId);
      q = q.in("category_id", [input.categoryId, ...(kids ?? []).map((k) => k.id)]);
    }
    if (input.scope === "ids") q = q.in("id", input.ids ?? []);
    const { data, error } = await q;
    if (error) throw error;
    for (const p of data ?? []) {
      const base = Number(p.compare_at_price ?? p.price);
      const price = Math.round(base * (1 - pct / 100));
      await db.from("products").update({ compare_at_price: base, price }).eq("id", p.id);
    }
    refreshCatalog();
    return { ok: true, data: { count: data?.length ?? 0 } };
  } catch (e) {
    return fail(e);
  }
}

export async function removeDiscount(input: { scope: "all" | "category" | "ids"; categoryId?: string; ids?: string[] }): Promise<R<{ count: number }>> {
  try {
    const { db } = await requireAdmin();
    let q = db.from("products").select("id, compare_at_price").not("compare_at_price", "is", null);
    if (input.scope === "category" && input.categoryId) {
      const { data: kids } = await db.from("categories").select("id").eq("parent_id", input.categoryId);
      q = q.in("category_id", [input.categoryId, ...(kids ?? []).map((k) => k.id)]);
    }
    if (input.scope === "ids") q = q.in("id", input.ids ?? []);
    const { data, error } = await q;
    if (error) throw error;
    for (const p of data ?? []) await db.from("products").update({ price: p.compare_at_price, compare_at_price: null }).eq("id", p.id);
    refreshCatalog();
    return { ok: true, data: { count: data?.length ?? 0 } };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Kategori ─────────────
export async function saveCategory(c: { id?: string; name: string; slug?: string; parent_id?: string | null; description?: string; image_url?: string | null; sort?: number | string; is_active: boolean }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    if (!c.name.trim()) return { ok: false, error: "Kategori adı gerekli" };
    const row = { name: c.name.trim(), slug: slugify(c.slug || c.name), parent_id: c.parent_id || null, description: c.description?.trim() || null, image_url: c.image_url || null, sort: num(c.sort) ?? 0, is_active: c.is_active };
    const { error } = c.id ? await db.from("categories").update(row).eq("id", c.id) : await db.from("categories").insert(row);
    if (error) throw error.code === "23505" ? new Error("Bu adres (slug) zaten kullanılıyor") : error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(id: string): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("categories").delete().eq("id", id);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Araçlar ─────────────
export async function saveBrand(b: { id?: string; name: string }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const row = { name: b.name.trim(), slug: slugify(b.name) };
    const { error } = b.id ? await db.from("vehicle_brands").update(row).eq("id", b.id) : await db.from("vehicle_brands").insert(row);
    if (error) throw error.code === "23505" ? new Error("Bu marka zaten var") : error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteBrand(id: string): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("vehicle_brands").delete().eq("id", id);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveModel(m: { id?: string; brand_id: string; name: string }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const row = { brand_id: m.brand_id, name: m.name.trim(), slug: slugify(m.name) };
    const { error } = m.id ? await db.from("vehicle_models").update(row).eq("id", m.id) : await db.from("vehicle_models").insert(row);
    if (error) throw error.code === "23505" ? new Error("Bu model zaten var") : error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteModel(id: string): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("vehicle_models").delete().eq("id", id);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Siparişler ─────────────
export async function updateOrder(id: string, patch: { status?: string; admin_note?: string }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { data: before } = await db.from("orders").select("status").eq("id", id).single();
    const { error } = await db.from("orders").update(patch).eq("id", id);
    if (error) throw error;
    // Sipariş onaylandığında stok düş, iptalde geri ekle (stok takibi yapılan ürünler için)
    if (patch.status && before && patch.status !== before.status) {
      const wasCounted = ["confirmed", "paid", "shipped", "delivered"].includes(before.status);
      const isCounted = ["confirmed", "paid", "shipped", "delivered"].includes(patch.status);
      if (wasCounted !== isCounted) {
        const sign = isCounted ? -1 : 1;
        const { data: items } = await db.from("order_items").select("product_id, variant_id, quantity").eq("order_id", id);
        for (const it of items ?? []) {
          if (it.variant_id) {
            const { data: v } = await db.from("product_variants").select("stock").eq("id", it.variant_id).maybeSingle();
            if (v && v.stock !== null) await db.from("product_variants").update({ stock: Math.max(0, v.stock + sign * it.quantity) }).eq("id", it.variant_id);
          }
          if (it.product_id) {
            const { data: p } = await db.from("products").select("stock").eq("id", it.product_id).maybeSingle();
            if (p && p.stock !== null) await db.from("products").update({ stock: Math.max(0, p.stock + sign * it.quantity) }).eq("id", it.product_id);
          }
        }
        refreshCatalog();
      }
    }
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteOrder(id: string): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("orders").delete().eq("id", id);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Vitrin ─────────────
export async function saveBanner(b: { id?: string; placement: "hero" | "promo"; eyebrow?: string; title: string; subtitle?: string; image_url?: string | null; cta_label?: string; cta_url?: string; theme: "light" | "dark"; sort?: number | string; is_active: boolean }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    if (!b.title.trim()) return { ok: false, error: "Başlık gerekli" };
    const row = { placement: b.placement, eyebrow: b.eyebrow || null, title: b.title.trim(), subtitle: b.subtitle || null, image_url: b.image_url || null, cta_label: b.cta_label || null, cta_url: b.cta_url || null, theme: b.theme, sort: num(b.sort) ?? 0, is_active: b.is_active };
    const { error } = b.id ? await db.from("banners").update(row).eq("id", b.id) : await db.from("banners").insert(row);
    if (error) throw error;
    updateTag(TAGS.home);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteBanner(id: string): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("banners").delete().eq("id", id);
    if (error) throw error;
    updateTag(TAGS.home);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveSetting(key: "announcement" | "contact" | "social" | "advantages", value: unknown): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = await db.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) throw error;
    updateTag(TAGS.settings);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Yorumlar ─────────────
export async function moderateReview(id: string, action: "approve" | "hide" | "delete"): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { error } = action === "delete" ? await db.from("reviews").delete().eq("id", id) : await db.from("reviews").update({ is_approved: action === "approve" }).eq("id", id);
    if (error) throw error;
    updateTag(TAGS.reviews);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Toplu ürün ekleme ─────────────
export type ImportRow = { ad: string; fiyat: string; indirimsiz_fiyat?: string; stok?: string; kategori?: string; marka?: string; model?: string; yil_baslangic?: string; yil_bitis?: string; kisa_aciklama?: string; aciklama?: string; aktif?: string; gorsel_url?: string };

export async function bulkImport(rows: ImportRow[]): Promise<R<{ created: number; errors: string[] }>> {
  try {
    const { db } = await requireAdmin();
    const { data: cats } = await db.from("categories").select("id, slug, name");
    const errors: string[] = [];
    let created = 0;
    for (const [i, r] of rows.slice(0, 1000).entries()) {
      const line = i + 2;
      const price = num(r.fiyat?.replace(",", "."));
      if (!r.ad?.trim() || price === null) {
        errors.push(`Satır ${line}: ad ve fiyat zorunlu`);
        continue;
      }
      const cat = r.kategori ? cats?.find((c) => c.slug === slugify(r.kategori!) || c.name.toLowerCase() === r.kategori!.toLowerCase()) : null;
      if (r.kategori && !cat) errors.push(`Satır ${line}: “${r.kategori}” kategorisi bulunamadı, kategorisiz eklendi`);
      const slug = await uniqueSlug(db, slugify(r.ad));
      const { data, error } = await db
        .from("products")
        .insert({
          name: r.ad.trim(),
          slug,
          price,
          compare_at_price: num(r.indirimsiz_fiyat?.replace(",", ".")),
          stock: num(r.stok),
          category_id: cat?.id ?? null,
          short_description: r.kisa_aciklama || null,
          description: r.aciklama || null,
          is_active: !["0", "hayır", "hayir", "pasif", "false"].includes((r.aktif ?? "").trim().toLowerCase()),
        })
        .select("id")
        .single();
      if (error) {
        errors.push(`Satır ${line}: ${error.message}`);
        continue;
      }
      if (r.marka?.trim() && r.model?.trim()) {
        const model_id = await ensureModel(db, r.marka, r.model);
        await db.from("product_fitments").insert({ product_id: data.id, model_id, year_from: num(r.yil_baslangic), year_to: num(r.yil_bitis) });
      }
      if (r.gorsel_url?.trim()) {
        const urls = r.gorsel_url.split(/[|;]/).map((u) => u.trim()).filter((u) => u.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`));
        if (urls.length) await db.from("product_images").insert(urls.map((url, sort) => ({ product_id: data.id, url, sort })));
      }
      created++;
    }
    refreshCatalog();
    return { ok: true, data: { created, errors } };
  } catch (e) {
    return fail(e);
  }
}
