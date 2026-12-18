"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { TAGS } from "@/lib/data";
import { ORDER_PAYMENT_STATUS, type OrderPaymentStatus } from "@/lib/payments";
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
  pattern: "cizgili" | "diamond" | "pirinc" | "parlak" | null;
  colors: ("siyah" | "bej")[];
  heels: ("plastik" | "metal")[];
  mat_types: ("standart" | "halili")[];
  /** Ürüne özel standart fiyat (boşsa genel fiyat kuralı) */
  custom_price?: number | string | null;
  review_note?: string | null;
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
  images: { id?: string; url: string; alt?: string | null; width?: number | null; height?: number | null; kind?: "paspas" | "arac"; color?: "siyah" | "bej" | null; mat_type?: "standart" | "halili" | null }[];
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
    const custom = num(p.custom_price);
    if (custom !== null && custom < 100) return { ok: false, error: "Özel fiyat geçersiz (boş bırakılırsa genel fiyat uygulanır)" };
    const pattern = ["cizgili", "diamond", "pirinc", "parlak"].includes(p.pattern ?? "") ? p.pattern : null;
    const colors = [...new Set(p.colors.filter((c) => c === "siyah" || c === "bej"))];
    const heels = [...new Set(p.heels.filter((h) => h === "plastik" || h === "metal"))];
    const mat_types = [...new Set(p.mat_types.filter((m) => m === "standart" || m === "halili"))];
    if (!colors.length || !heels.length || !mat_types.length) return { ok: false, error: "En az bir renk, topukluk ve paspas tipi seçin" };
    const review_note = p.review_note?.trim() || null;
    if (p.is_active && !pattern) return { ok: false, error: "Deseni belirlenmemiş ürünün fiyatı yoktur; yayına alınamaz." };
    if (p.is_active && review_note) return { ok: false, error: "Kontrol notu olan ürün yayına alınamaz. Uyumu doğruladıktan sonra notu silin." };
    const slug = await uniqueSlug(db, slugify(p.slug?.trim() || p.name), p.id);
    const row = {
      name: p.name.trim(),
      slug,
      short_description: p.short_description?.trim() || null,
      description: p.description?.trim() || null,
      category_id: p.category_id || null,
      // price ve compare_at_price veritabanı tetikleyicisiyle fiyat kuralından hesaplanır
      pattern,
      colors,
      heels,
      mat_types,
      custom_price: custom,
      review_note,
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
      const data = { product_id: id, url: img.url, alt: img.alt || null, width: img.width ?? null, height: img.height ?? null, sort, kind: img.kind === "arac" ? "arac" : "paspas", color: img.color ?? null, mat_type: img.mat_type ?? null };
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
      if (count) return { ok: false, error: `${count} ürünün fiyatı/deseni belirlenmemiş; yayına alınamaz.` };
      const { count: flagged } = await db.from("products").select("id", { count: "exact", head: true }).in("id", ids).not("review_note", "is", null);
      if (flagged) return { ok: false, error: `${flagged} üründe kontrol notu var (şüpheli eşleşme); önce ürün sayfasında doğrulayıp notu silin.` };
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

export async function quickUpdateProduct(id: string, patch: { custom_price?: number | null; stock?: number | null }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    if (patch.custom_price != null && !(patch.custom_price >= 100)) return { ok: false, error: "Özel fiyat geçersiz" };
    const { error } = await db.from("products").update(patch).eq("id", id);
    if (error) throw error;
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Fiyat & Kampanya (merkezi kurallar: site_settings 'pricing' / 'campaign') ─────────────
export async function savePricing(v: { standard: number | string; metal_add: number | string; carpet: number | string; cod_fee: number | string; pickup_discount?: number | string }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const value = { standard: num(v.standard), metal_add: num(v.metal_add), carpet: num(v.carpet), cod_fee: num(v.cod_fee), pickup_discount: num(v.pickup_discount ?? 150) };
    if (!value.standard || value.standard < 100) return { ok: false, error: "Standart fiyat geçersiz" };
    if (!value.carpet || value.carpet < 100) return { ok: false, error: "Halılı fiyat geçersiz" };
    if (value.metal_add === null || value.metal_add < 0 || value.cod_fee === null || value.cod_fee < 0 || value.pickup_discount === null || value.pickup_discount < 0) return { ok: false, error: "Farklar 0 veya daha büyük olmalı" };
    // Ürün fiyatları veritabanı tetikleyicisiyle (settings_reprice_trigger) yeniden hesaplanır.
    const { error } = await db.from("site_settings").upsert({ key: "pricing", value, updated_at: new Date().toISOString() });
    if (error) throw error;
    updateTag(TAGS.settings);
    refreshCatalog();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveCampaign(v: { name: string; amount: number | string; starts_at: string | null; ends_at: string | null; active: boolean; history_verified: boolean }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const amount = num(v.amount) ?? 0;
    if (amount < 0) return { ok: false, error: "İndirim tutarı geçersiz" };
    const iso = (x: string | null) => (x ? new Date(x).toISOString() : null);
    const value = { name: v.name.trim().slice(0, 80), amount, starts_at: iso(v.starts_at), ends_at: iso(v.ends_at), active: !!v.active, history_verified: !!v.history_verified };
    if (value.starts_at && value.ends_at && value.ends_at <= value.starts_at) return { ok: false, error: "Bitiş tarihi başlangıçtan sonra olmalı" };
    const { error } = await db.from("site_settings").upsert({ key: "campaign", value, updated_at: new Date().toISOString() });
    if (error) throw error;
    updateTag(TAGS.settings);
    refreshCatalog();
    return { ok: true };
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
export async function updateOrder(id: string, patch: { status?: string; admin_note?: string; payment_status?: OrderPaymentStatus }): Promise<R> {
  try {
    const { db } = await requireAdmin();
    if (patch.payment_status && !ORDER_PAYMENT_STATUS.includes(patch.payment_status)) return { ok: false, error: "Geçersiz ödeme durumu" };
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

export async function saveSetting(key: "announcement" | "contact" | "social" | "advantages" | "videos", value: unknown): Promise<R> {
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
export async function moderateReview(id: string, action: "approve" | "hide" | "delete" | "photo"): Promise<R> {
  try {
    const { db } = await requireAdmin();
    const { data: r } = await db.from("reviews").select("photo_path, photo_url, user_id").eq("id", id).maybeSingle();
    if (!r) return { ok: false, error: "Yorum bulunamadı" };
    // Herkese açık kopya: review-photos-public/<üye>/<yorum>.webp — yalnızca onaylı yorumda bulunur.
    const publicPath = r.photo_path ? `${r.user_id ?? "misafir"}/${id}.webp` : null;
    const dropPublic = async () => { if (publicPath) await db.storage.from("review-photos-public").remove([publicPath]); };
    const dropPrivate = async () => { if (r.photo_path) await db.storage.from("review-photos").remove([r.photo_path]); };
    let patch: Record<string, unknown>;
    if (action === "delete") {
      await dropPublic();
      await dropPrivate();
      const { error } = await db.from("reviews").delete().eq("id", id);
      if (error) throw error;
      updateTag(TAGS.reviews);
      return { ok: true };
    } else if (action === "photo") {
      await dropPublic();
      await dropPrivate();
      patch = { photo_path: null, photo_url: null };
    } else if (action === "approve") {
      patch = { is_approved: true };
      if (r.photo_path && publicPath) {
        const { data: file, error: dlErr } = await db.storage.from("review-photos").download(r.photo_path);
        if (dlErr || !file) throw new Error("Yorum fotoğrafı okunamadı");
        const { error: upErr } = await db.storage.from("review-photos-public").upload(publicPath, file, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
        if (upErr) throw upErr;
        patch.photo_url = db.storage.from("review-photos-public").getPublicUrl(publicPath).data.publicUrl;
      }
    } else {
      await dropPublic();
      patch = { is_approved: false, photo_url: null };
    }
    const { error } = await db.from("reviews").update(patch).eq("id", id);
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
      if (!r.ad?.trim()) {
        errors.push(`Satır ${line}: ürün adı zorunlu`);
        continue;
      }
      // Fiyat merkezi kuraldan gelir; desen addan anlaşılamazsa ürün pasif eklenir.
      const pattern = /pirinç|pirinc/i.test(r.ad) ? "pirinc" : /diamond/i.test(r.ad) ? "diamond" : /çizgili|cizgili/i.test(r.ad) ? "cizgili" : /parlak/i.test(r.ad) ? "parlak" : null;
      const wantActive = !["0", "hayır", "hayir", "pasif", "false"].includes((r.aktif ?? "").trim().toLowerCase());
      if (wantActive && !pattern) errors.push(`Satır ${line}: desen anlaşılamadı, pasif eklendi`);
      const cat = r.kategori ? cats?.find((c) => c.slug === slugify(r.kategori!) || c.name.toLowerCase() === r.kategori!.toLowerCase()) : null;
      if (r.kategori && !cat) errors.push(`Satır ${line}: “${r.kategori}” kategorisi bulunamadı, kategorisiz eklendi`);
      const slug = await uniqueSlug(db, slugify(r.ad));
      const { data, error } = await db
        .from("products")
        .insert({
          name: r.ad.trim(),
          slug,
          pattern,
          stock: num(r.stok),
          category_id: cat?.id ?? null,
          short_description: r.kisa_aciklama || null,
          description: r.aciklama || null,
          is_active: wantActive && !!pattern,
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
