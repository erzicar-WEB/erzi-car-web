import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/** Ziyaretçinin (anon) tarayıcıdan doğrudan Supabase API'sine yapabileceklerini dener. */
function env() {
  const vars: Record<string, string> = { ...process.env } as Record<string, string>;
  try {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m && !vars[m[1]]) vars[m[1]] = m[2];
    }
  } catch {}
  return { url: vars.NEXT_PUBLIC_SUPABASE_URL, key: vars.NEXT_PUBLIC_SUPABASE_ANON_KEY };
}
const { url, key } = env();
const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

test.describe("Veritabanı güvenliği (anon)", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "masaustu-1440" || !url, "Tek projede çalışır"));

  test("ürünler okunabilir ama yazılamaz/değiştirilemez/silinemez", async ({ request }) => {
    const read = await request.get(`${url}/rest/v1/products?select=id,price&limit=1`, { headers: h });
    expect(read.status()).toBe(200);
    const [p] = await read.json();
    const ins = await request.post(`${url}/rest/v1/products`, { headers: h, data: { slug: "hack", name: "x", price: 1 } });
    expect([401, 403]).toContain(ins.status());
    const upd = await request.patch(`${url}/rest/v1/products?id=eq.${p.id}`, { headers: { ...h, Prefer: "return=representation" }, data: { price: 1 } });
    expect(upd.ok() ? (await upd.json()).length : 0).toBe(0);
    const del = await request.delete(`${url}/rest/v1/products?id=eq.${p.id}`, { headers: { ...h, Prefer: "return=representation" } });
    expect(del.ok() ? (await del.json()).length : 0).toBe(0);
    const again = await request.get(`${url}/rest/v1/products?select=price&id=eq.${p.id}`, { headers: h });
    expect((await again.json())[0].price).toBe(p.price);
  });

  test("siparişler, yöneticiler ve izin listesi okunamaz", async ({ request }) => {
    for (const t of ["orders", "order_items", "admins", "admin_emails"]) {
      const r = await request.get(`${url}/rest/v1/${t}?select=*&limit=5`, { headers: h });
      const body = r.ok() ? await r.json() : [];
      expect(body, t).toEqual([]);
    }
  });

  test("onaysız yorumlar görünmez, yorum onaylı olarak eklenemez", async ({ request }) => {
    const r = await request.get(`${url}/rest/v1/reviews?select=id&is_approved=eq.false`, { headers: h });
    expect(await r.json()).toEqual([]);
    const ins = await request.post(`${url}/rest/v1/reviews`, { headers: h, data: { product_id: null, author_name: "Saldırgan", rating: 5, comment: "Sahte onaylı yorum", is_approved: true } });
    expect(ins.ok()).toBe(false);
  });

  test("iç fonksiyonlar çağrılamaz, is_admin false döner", async ({ request }) => {
    for (const fn of ["grant_admin_from_allowlist", "refresh_product_search", "fitments_search_trigger"]) {
      const r = await request.post(`${url}/rest/v1/rpc/${fn}`, { headers: h, data: fn === "refresh_product_search" ? { p_id: "00000000-0000-0000-0000-000000000000" } : {} });
      expect(r.ok(), fn).toBe(false);
    }
    const a = await request.post(`${url}/rest/v1/rpc/is_admin`, { headers: h, data: {} });
    expect(await a.json()).toBe(false);
  });

  test("sipariş fiyatı istemciden değiştirilemez", async ({ request }) => {
    const [p] = await (await request.get(`${url}/rest/v1/products?select=id,price&limit=1`, { headers: h })).json();
    const r = await request.post(`${url}/rest/v1/rpc/create_order`, {
      headers: h,
      data: { p_customer_name: "Güvenlik Testi", p_phone: "05550000000", p_city: "Test", p_district: "", p_address: "Otomatik güvenlik testi — silinecek", p_note: "", p_items: [{ product_id: p.id, quantity: 1, price: 1 }] },
    });
    expect(r.ok()).toBe(true);
    const [row] = await r.json();
    expect(Number(row.out_total)).toBe(Number(p.price));
  });

  test("görsel deposuna anon yükleme/silme yapılamaz", async ({ request }) => {
    const up = await request.post(`${url}/storage/v1/object/media/hack-${Date.now()}.png`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "image/png" },
      data: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
    });
    expect(up.ok()).toBe(false);
    const list = await request.post(`${url}/storage/v1/object/list/media`, { headers: h, data: { prefix: "", limit: 10 } });
    const items = list.ok() ? await list.json() : [];
    expect(items).toEqual([]);
  });

  test("yönetim paneli girişsiz açılmaz", async ({ page }) => {
    await page.goto("/admin/urunler");
    await expect(page).toHaveURL(/\/admin\/giris/);
    await page.getByLabel("E-posta").fill("yetkisiz@example.com");
    await page.getByLabel("Şifre").fill("yanlis-sifre-123");
    await page.getByRole("button", { name: /Giriş/ }).click();
    await expect(page.getByRole("alert").or(page.getByText(/hatalı|geçersiz|yanlış/i)).first()).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/giris/);
  });
});
