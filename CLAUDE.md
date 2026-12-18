@AGENTS.md

# ERZİ Oto Aksesuar (erzicar.com)

Next.js 16 (App Router, `cacheComponents`) · TypeScript · Tailwind v4 · Supabase · Netlify. Kurulum ve akışlar: README.md, açık işler: TODO.md.

## Kurallar
- Basit, hızlı, premium, güvenli. Kullanıcı onayı olmadan yeni özellik, ücretli servis veya abonelik ekleme.
- Canlı alan adını/DNS'i onay olmadan değiştirme. Hosting Netlify (Vercel değil).
- Supabase: yalnızca "Erzi Car Web" projesi (`faukymivrrpalwbbpxnv`). "Erzi yönetim" uygulamasının veritabanına asla dokunma.
- Online ödeme yok: sepet → `create_order(p_customer jsonb, p_items, p_payment, p_delivery)` RPC (0014) → WhatsApp (+90 539 339 8099). Ödeme yalnızca IBAN/Havale/EFT (kapıda ödeme kaldırıldı; eski siparişlerde `kapida` kalabilir). Teslimat: `kargo` (ücretsiz) veya `depo` (sipariş başına `pricing.pickup_discount`, varsayılan 150 TL). Depo konumu: `contact.address` / `contact.maps_url`. Sitede banka bilgisi yok. Kart verisi asla toplanmaz/saklanmaz.
- Müşteri üyeliği isteğe bağlıdır (misafir sipariş çalışmaya devam eder). Eski misafir siparişler e-posta/telefonla hesaba **otomatik bağlanmaz**.
- İndirim iddiası (üstü çizili fiyat, “X TL indirim”) yalnızca kampanya `history_verified=true` iken gösterilir. “Türkiye'de tek” gibi doğrulanmamış iddiaları yazma; Diamond ifadelerini başka desenlere uygulama; Pirinç ürünleri Diamond yapma.
- Sahte yorum, doğrulanmamış şirket bilgisi veya garanti vaadi yazma. Varsayılan dil Türkçe (`src/i18n`).
- Gizli anahtarlar yalnızca `.env.local` / Netlify ortam değişkenlerinde; `.env*` git dışı (`.env.example` hariç).
- Yönetici şifresini asla koda, teste veya sohbete yazma; testler `ADMIN_EMAIL`/`ADMIN_PASSWORD` ortam değişkeniyle çalışır.

## Mimari notlar
- Veri: `src/lib/data.ts` (`'use cache'` + `cacheTag`); panel yazımları `src/app/actions/admin.ts` içinde `requireAdmin()` + `updateTag`.
- Yetki: `admins` tablosu (user_id) + RLS `is_admin()`; e-postaya değil kullanıcı kimliğine dayanır. Müşteri = `customers` satırı olan sıradan auth kullanıcısı; müşteri kendini admin yapamaz, `delete_my_account` adminleri reddeder.
- Müşteri tabloları (0007–0010): `tr_districts` (81 il/973 ilçe, adres FK), `customers`, `customer_addresses`, `favorites`, `payments`; `orders.user_id`. Hepsi RLS ile yalnızca sahibine (ve admin'e) açık. `reviews` tetikleyicisi onayı, `user_id`, `verified_purchase` (yalnızca `status='delivered'` VE `payment_status='alindi'`) ve fotoğraf sahipliğini sunucuda belirler. Yorum fotoğrafı: üye özel `review-photos` deposuna yükler (`photo_path`); yönetici onaylarken `review-photos-public`'e kopyalanır (`photo_url`), onay kalkınca silinir. Onaysız fotoğrafa herkese açık adres verme. Sipariş durumu (`status`) ile ödeme durumu (`payment_status` + `payments`) ayrıdır.
- Müşteri oturumu: `src/lib/customer.ts` (`requireCustomer`, `safeNext`), işlemler `src/app/actions/account.ts`, e-posta bağlantıları `/auth/callback`. Favoriler: misafirde localStorage, üyede tablo (`src/lib/favorites.ts`). İl/ilçe: `src/lib/tr-locations.ts` (yerel veri, ücretli API yok).
- `src/proxy.ts`: eski Wix `/product-page/*` → `legacy_slugs` ile 301; `/admin/*` oturum koruması.
- Çalışma zamanı API'leri (params, searchParams, cookies, usePathname) `<Suspense>` içinde olmalı.
- Tailwind özel sınıfları `@utility` ile (`globals.css`). Metin grisi `#6E6E73` (AA kontrast).
- Fiyat: tek kaynak `site_settings` (`pricing`, `campaign`) + `src/lib/pricing.ts` (gösterim). Sipariş tutarı yalnızca sunucuda: `quote_cart` / `create_order(…, p_items, p_payment)` (0006). `products.price` tetikleyiciyle hesaplanır (desen yoksa 0 → yayınlanamaz); `custom_price` ürüne özel standart fiyat.
- Varyant modeli: ürün = araç + desen; `colors`, `heels`, `mat_types` dizileri gerçekten var olan seçenekler (otomatik kombinasyon üretme). Halılı ⇒ metal topuk. Varyant görselleri `product_images.color/mat_type` ile etiketli; kapak hiçbir zaman araç (`kind='arac'`) veya varyant görseli değildir. `review_note` dolu ürün yayına alınamaz.
- Ön işlemede `Date.now()` kullanma: istemci bileşenleri saati `usePricing().now` üzerinden alır (sunucuda `settings.cached_at`).
- Şema değişikliği: `supabase/migrations/` altına yeni numaralı dosya ekle ve uygula.
- Yayın hazırlığı aşaması: yeni özellik ekleme, ürün/fiyat/kampanya/görsel/tasarım değiştirme, kart ödemesine başlama. Yasal sayfalara şirket bilgisi uydurma (eksikler: `docs/yayin-hazirligi.md`). E-posta şablonları `supabase/templates/` (panelden elle yüklenir).
- `npx eslint src` temiz tutulmalı (efekt içinde senkron setState yerine render sırasında önceki değere göre ayarlama).

## Komutlar (Windows'ta önce `$env:Path = "C:\Program Files\nodejs;" + $env:Path`)
- `npm run dev` / `npm run build` / `npm run start`
- Tip kontrolü: `npx next typegen; npx tsc --noEmit`
- RLS testleri SQL ile: DO bloğunda geçici `auth.users` ekle → `set_config('request.jwt.claims', …)` + `set local role authenticated` → sonuçları diziye topla → `raise exception 'rollback'` (kayıt kalmaz). Sahte e-postayla gerçek kayıt formu gönderme.
- Testler (build + start sonrası): `npx playwright test` — 375/390/430/768/1440 px; sipariş testi gerçek kayıt oluşturur, sonra silinmeli; spam sınırı nedeniyle aynı telefonla 10 dakikada en fazla 3 sipariş.
