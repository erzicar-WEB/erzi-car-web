@AGENTS.md

# ERZİ Oto Aksesuar (erzicar.com)

Next.js 16 (App Router, `cacheComponents`) · TypeScript · Tailwind v4 · Supabase · Netlify. Kurulum ve akışlar: README.md, açık işler: TODO.md.

## Kurallar
- Basit, hızlı, premium, güvenli. Kullanıcı onayı olmadan yeni özellik, ücretli servis veya abonelik ekleme.
- Canlı alan adını/DNS'i onay olmadan değiştirme. Hosting Netlify (Vercel değil).
- Supabase: yalnızca "Erzi Car Web" projesi (`faukymivrrpalwbbpxnv`). "Erzi yönetim" uygulamasının veritabanına asla dokunma.
- Online ödeme yok, müşteri üyeliği yok: sepet → `create_order` RPC → WhatsApp (+90 539 339 8099), ödeme IBAN ile manuel.
- Sahte yorum, doğrulanmamış şirket bilgisi veya garanti vaadi yazma. Varsayılan dil Türkçe (`src/i18n`).
- Gizli anahtarlar yalnızca `.env.local` / Netlify ortam değişkenlerinde; `.env*` git dışı (`.env.example` hariç).
- Yönetici şifresini asla koda, teste veya sohbete yazma; testler `ADMIN_EMAIL`/`ADMIN_PASSWORD` ortam değişkeniyle çalışır.

## Mimari notlar
- Veri: `src/lib/data.ts` (`'use cache'` + `cacheTag`); panel yazımları `src/app/actions/admin.ts` içinde `requireAdmin()` + `updateTag`.
- Yetki: `admins` tablosu (user_id) + RLS `is_admin()`; e-postaya değil kullanıcı kimliğine dayanır.
- `src/proxy.ts`: eski Wix `/product-page/*` → `legacy_slugs` ile 301; `/admin/*` oturum koruması.
- Çalışma zamanı API'leri (params, searchParams, cookies, usePathname) `<Suspense>` içinde olmalı.
- Tailwind özel sınıfları `@utility` ile (`globals.css`). Metin grisi `#6E6E73` (AA kontrast).
- Şema değişikliği: `supabase/migrations/` altına yeni numaralı dosya ekle ve uygula.

## Komutlar (Windows'ta önce `$env:Path = "C:\Program Files\nodejs;" + $env:Path`)
- `npm run dev` / `npm run build` / `npm run start`
- Tip kontrolü: `npx next typegen; npx tsc --noEmit`
- Testler (build + start sonrası): `npx playwright test` — 375/390/430/768/1440 px; sipariş testi gerçek kayıt oluşturur, sonra silinmeli; spam sınırı nedeniyle aynı telefonla 10 dakikada en fazla 3 sipariş.
