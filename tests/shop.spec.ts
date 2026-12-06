import { expect, test, type Page } from "@playwright/test";

const PRODUCT = "togg-t10x-2024-8d-tam-havuzlu-pirinc-desen-oto-paspas";

/** Sayfadaki benzersiz ürün bağlantıları (main içinde). */
const productHrefs = (page: Page) =>
  page.locator('main a[href^="/urun/"]:visible').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!))]);

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "yatay taşma olmamalı").toBeLessThanOrEqual(1);
}

test.describe("Mağaza", () => {
  test("ana sayfa açılır, taşma yok, temel bölümler var", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("#aracini-sec")).toBeVisible();
    await expect(page.locator('a[href^="/urun/"]').first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("ürün arama (anlık öneri)", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ara" }).first().click();
    const input = page.getByRole("dialog", { name: "Ürün ara" }).getByRole("searchbox", { name: "Arama" });
    await input.fill("togg");
    const hit = page.getByRole("dialog", { name: "Ürün ara" }).locator('a[href^="/urun/togg-"]').first();
    await expect(hit).toBeVisible();
    await input.press("Enter");
    await expect(page).toHaveURL(/\/urunler\?q=togg/);
    await expect.poll(async () => (await productHrefs(page)).sort()).toEqual([
      "/urun/togg-t10f-2025-7-mm-dari-deseni-beyaz-eva-oto-paspas",
      "/urun/togg-t10x-2024-8d-tam-havuzlu-pirinc-desen-oto-paspas",
    ]);
  });

  test("araç filtresi (marka → model → yıl)", async ({ page }) => {
    await page.goto("/");
    const finder = page.locator("#aracini-sec");
    await finder.getByLabel("Marka").selectOption("toyota");
    await finder.getByLabel("Model").selectOption("corolla");
    await finder.getByLabel("Yıl").selectOption("2020");
    await finder.getByRole("button", { name: "Ürünleri Göster" }).click();
    await expect(page).toHaveURL(/marka=toyota.*model=corolla.*yil=2020/);
    // Yalnızca 2020'ye uyan Corolla ürünleri (2017/2018 ve diğer markalar yok)
    await expect.poll(async () => (await productHrefs(page)).sort()).toEqual([
      "/urun/toyota-corolla-2020-7-mm-dari-deseni-beyaz-eva-oto-paspas",
      "/urun/toyota-corolla-2020-8d-tam-havuzlu-pirinc-desen-oto-paspas",
    ]);
    await noHorizontalOverflow(page);
  });

  test("ürün detay: başlık, fiyat, uyumluluk, JSON-LD", async ({ page }) => {
    await page.goto(`/urun/${PRODUCT}`);
    await expect(page.locator("h1")).toHaveText(/Togg T10X \(2024\)/);
    await expect(page.getByText(/6\.199/).first()).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const product = ld.flatMap((t) => [JSON.parse(t)].flat()).find((j) => j["@type"] === "Product");
    expect(product?.name).toContain("Togg T10X");
    expect(product?.offers?.priceCurrency).toBe("TRY");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/urun\/togg-t10x/);
    await noHorizontalOverflow(page);
  });

  test("sepet: birden fazla ürün, adet, toplam", async ({ page }) => {
    await page.goto(`/urun/${PRODUCT}`);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/urun/fiat-egea-2025-7-mm-dari-deseni-beyaz-eva-oto-paspas");
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/sepet");
    await expect(page.locator('main a[href^="/urun/"]')).not.toHaveCount(0);
    await page.getByRole("button", { name: "Artır" }).first().click();
    await expect(page.getByText(/18\.597/).first()).toBeVisible(); // 3 × 6.199
    await expect(page.getByText(/IBAN/).first()).toBeVisible();
    await noHorizontalOverflow(page);
  });

  test("sipariş → WhatsApp yönlendirmesi (yalnızca masaüstü projesinde gerçek sipariş)", async ({ page, context }, info) => {
    test.skip(info.project.name !== "masaustu-1440", "Veritabanına tek test siparişi yazılır");
    const waUrls: string[] = [];
    await context.route("https://wa.me/**", (route) => { waUrls.push(route.request().url()); return route.abort(); });
    await page.goto(`/urun/${PRODUCT}`);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/sepet");
    await page.getByLabel("Ad Soyad").fill("Playwright Test");
    await page.getByLabel("Telefon").fill("0555 000 00 00");
    await page.getByLabel("İl", { exact: true }).fill("İstanbul");
    await page.getByLabel("İlçe").fill("Arnavutköy");
    await page.getByLabel("Açık adres").fill("Otomatik test siparişi — silinecek");
    await page.getByRole("button", { name: /Siparişi WhatsApp ile Gönder/ }).click();
    await expect(page.getByRole("heading", { name: "Siparişiniz alındı" })).toBeVisible({ timeout: 20_000 });
    const link = page.getByRole("link", { name: /WhatsApp mesajını aç/ });
    const href = (await link.getAttribute("href"))!;
    expect(href).toMatch(/^https:\/\/wa\.me\/905393398099\?text=/);
    const text = decodeURIComponent(href.split("text=")[1]);
    expect(text).toMatch(/Sipariş No: ERZ\d+/);
    expect(text).toContain("Togg T10X");
    expect(text).toContain("6.199");
    expect(text).toContain("IBAN");
    // sepet temizlendi
    await page.goto("/sepet");
    await expect(page.getByRole("button", { name: /Siparişi WhatsApp ile Gönder/ })).toHaveCount(0);
  });

  test("iskelet (skeleton) yükleme durumu HTML'de akışla gelir", async ({ request }) => {
    const res = await request.get(`/urunler?q=skeleton-${Date.now()}`);
    const html = await res.text();
    expect(html).toContain("skeleton");
  });
});

test.describe("Eski Wix adresleri", () => {
  const cases: [string, string][] = [
    ["/product-page/toog-t10x-2024-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas", "/urun/togg-t10x-2024-8d-tam-havuzlu-pirinc-desen-oto-paspas"],
    ["/product-page/fiat-doblò-2017-2023-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas", "/urun/fiat-doblo-2017-2023-8d-tam-havuzlu-pirinc-desen-oto-paspas"],
    ["/product-page/corolla-2020-yeni-nesil-8d-tam-havuzlu-pirinç-desen-oto-paspas-1", "/urun/toyota-corolla-2020-8d-tam-havuzlu-pirinc-desen-oto-paspas"],
    ["/product-page/volkswagen-passat-b8-2020-el-dikişli-oto-paspas", "/urun/volkswagen-passat-b8-2020-el-dikisli-oto-paspas"],
    ["/product-page/olmayan-urun", "/urunler"],
    ["/category/all-products", "/urunler"],
    ["/category/oto-paspas", "/kategori/oto-paspas"],
    ["/shop", "/urunler"],
    ["/cart-page", "/sepet"],
  ];
  for (const [from, to] of cases) {
    test(`${decodeURI(from)} → ${to}`, async ({ request }, info) => {
      test.skip(info.project.name !== "masaustu-1440", "Sunucu tarafı; tek projede yeterli");
      const res = await request.get(encodeURI(from), { maxRedirects: 0 });
      expect([301, 308]).toContain(res.status());
      expect(new URL(res.headers()["location"], "http://x").pathname).toBe(to);
    });
  }
});

test.describe("SEO dosyaları", () => {
  test("sitemap 118 ürün içerir, robots admin'i kapatır", async ({ request }, info) => {
    test.skip(info.project.name !== "masaustu-1440");
    const sm = await (await request.get("/sitemap.xml")).text();
    expect(sm.match(/\/urun\//g)?.length).toBe(118);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Disallow: \/admin/);
    expect(robots).toMatch(/Sitemap: /);
  });
});
