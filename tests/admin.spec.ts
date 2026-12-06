import { expect, test } from "@playwright/test";

/**
 * Panel akışı: giriş → ürün ekle (görsel yükle) → düzenle → indirim tanımla → mağazada gör → sil.
 * Yönetici şifresi koda yazılmaz; yalnızca çalıştırırken ortam değişkeniyle verilir:
 *   $env:ADMIN_EMAIL="erzicar@gmail.com"; $env:ADMIN_PASSWORD="..."; npx playwright test admin --project=masaustu-1440
 */
const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;

// 1×1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("panel: ürün ekle, görsel yükle, düzenle, indirim, sil", async ({ page }, info) => {
  test.skip(!EMAIL || !PASSWORD, "ADMIN_EMAIL / ADMIN_PASSWORD verilmedi");
  test.skip(info.project.name !== "masaustu-1440" && info.project.name !== "mobil-390");
  test.setTimeout(120_000);
  const name = `Playwright Test Ürünü ${Date.now()}`;

  await page.goto("/admin/giris");
  await page.getByLabel("E-posta").fill(EMAIL!);
  await page.getByLabel("Şifre").fill(PASSWORD!);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  // Ekle
  await page.goto("/admin/urunler/yeni");
  await page.getByLabel("Ürün adı").fill(name);
  await page.getByLabel("Satış fiyatı (₺)").fill("1000");
  await page.locator('input[type="file"][multiple]').setInputFiles({ name: "test.png", mimeType: "image/png", buffer: PNG });
  await expect(page.locator('img[src*="/storage/v1/object/public/media/"]').first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page).toHaveURL(/\/admin\/urunler\/[0-9a-f-]{36}/, { timeout: 20_000 });

  // Düzenle + indirim (indirimsiz fiyat 1250 → %20)
  await page.getByLabel("Satış fiyatı (₺)").fill("990");
  await page.getByLabel("İndirimsiz fiyat (₺) — üstü çizili gösterilir").fill("1250");
  await expect(page.getByText("%21 indirim gösterilecek")).toBeVisible();
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByRole("status")).toContainText(/Kaydedildi/);

  // Mağazada anında görünür
  const slug = await page.getByLabel("Adres (slug)").inputValue();
  await page.goto(`/urun/${slug}`);
  await expect(page.locator("h1")).toHaveText(name);
  await expect(page.getByText("%21").first()).toBeVisible();

  // Sil
  await page.goBack();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Ürünü sil" }).click();
  await expect(page).toHaveURL(/\/admin\/urunler$/);
});
