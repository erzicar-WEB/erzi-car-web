# ERZİ Oto Aksesuar — erzicar.com

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · Supabase · Netlify

## Veritabanı (Supabase — yalnızca "Erzi Car Web" projesi)
Kurulum yapıldı. Sıfırdan kurmak gerekirse SQL Editor'de sırayla çalıştırın:
- `supabase/migrations/0001_schema.sql` — tablolar, RLS politikaları, sipariş fonksiyonu, `media` görsel deposu
- `supabase/migrations/0002_seed.sql` — Wix'ten aktarılan 118 ürün (136 eski kayıt, tekrarlar birleştirildi)
- `supabase/migrations/0003_harden.sql` — iç fonksiyonların API'den çağrılmasını kapatır
- `supabase/migrations/0004_rate_limit.sql` — sipariş ve yorum spam sınırı
- `supabase/migrations/0005_catalog_images.sql` — görsel türü (paspas/araç) ve fiyatsız ürünün yayına alınmasını engelleyen kural

### Üretici kataloğu görselleri
`scripts/katalog/` PDF’ten çıkarılmış 467 WebP görseli ve eşleşme listesini içerir. `.env.local` içine `SUPABASE_SERVICE_ROLE_KEY` ekleyip `node scripts/katalog/upload.mjs` çalıştırın: görseller `media/katalog/<marka>/` altına yüklenir ve `KAT-xxx` SKU’lu ürünlere bağlanır (tekrar çalıştırmak güvenli). Ayrıntılı eşleşme raporu: `docs/katalog-eslesme.md`.

> "Erzi yönetim" uygulamasının veritabanı bu projeyle hiçbir şekilde ilişkili değildir; ona dokunulmaz.

## Yönetici hesabı (erzicar@gmail.com)
Şifreyi yalnızca siz belirlersiniz; koda veya depoya şifre yazılmaz.
1. Supabase → **Authentication → Users → Add user → Create new user**
2. E-posta: `erzicar@gmail.com`, kendi güçlü şifreniz, **Auto Confirm User** işaretli.
3. Bu kadar. Veritabanındaki tetikleyici, onaylı ve izin listesindeki (`admin_emails`) e-postaya otomatik yönetici yetkisi verir.
4. Önerilir: **Authentication → Sign In / Providers → "Allow new users to sign up"** kapatın (müşteri üyeliği yok; panel
   dışında hesap gerekmez). Ayrıca **Confirm email** açık kalmalı.
5. Giriş: `https://<site>/admin/giris`

Başka bir yöneticiyi eklemek için: `insert into public.admin_emails (email) values ('yeni@ornek.com');` sonra 1–3. adımlar.

## Yerelde çalıştırma
1. `.env.example` → `.env.local` olarak kopyalayın, Supabase URL ve publishable/anon anahtarı girin.
2. `npm install` → `npm run dev` → http://localhost:3000 (panel: /admin)
3. Testler: `npm run build && npm run start`, ardından `npx playwright test`

## Yayına alma — Netlify
1. Depoyu GitHub'a gönderin (`.env.local` `.gitignore` kapsamında, gönderilmez).
2. Netlify → **Add new site → Import from Git** → depoyu seçin. Build ayarları `netlify.toml`'dan okunur
   (`npm run build`, Node 22). Next.js adaptörü Netlify tarafından otomatik kurulur; ek eklenti veya ücretli servis gerekmez.
3. **Site configuration → Environment variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = `https://www.erzicar.com`
4. Önce Netlify'ın verdiği `*.netlify.app` adresinde kontrol edin.
5. Alan adı (erzicar.com) **ayrıca onayla** taşınır: Netlify → Domain management → Add domain, ardından Wix'teki DNS
   kayıtları Netlify'ın gösterdiği değerlere çevrilir. Bu adım yapılana kadar canlı site Wix'te kalır.

## Sipariş ve ödeme akışı
Online ödeme yok, üyelik zorunlu değil. Müşteri sepete birden fazla ürün ekler → ad, telefon, adres girer → sipariş
veritabanına kaydedilir (fiyatlar sunucuda veritabanından hesaplanır) → WhatsApp (+90 539 339 8099) sipariş özetiyle açılır.
Ödeme IBAN'a havale/EFT ile alınır; IBAN bilgisi müşteriye WhatsApp'tan iletilir. Panelde durum: Yeni → Onaylandı →
Ödeme alındı → Kargoda → Teslim edildi (stok, sipariş onaylandığında düşer; iptalde geri eklenir).

## Yapı
- `src/app/(shop)` — mağaza: ana sayfa, /urunler, /kategori/[slug], /urun/[slug], /sepet, /hakkimizda, /iletisim
- `src/app/admin` — panel (ürün, sipariş, kategori, araç, kampanya/indirim, vitrin, yorum, ayar, toplu ekleme)
- `src/lib/data.ts` — önbellekli veri katmanı (`use cache` + `cacheTag`; panel değişiklikleri `updateTag` ile anında yansır)
- `src/proxy.ts` — eski Wix adresleri (`/product-page/...`) için 301 yönlendirme + panel oturum koruması
- `src/i18n` — dil sözlükleri (varsayılan Türkçe)
- `scripts/generate-seed.mjs` — ürün seed SQL üreticisi
- `tests/` — Playwright uçtan uca testleri
