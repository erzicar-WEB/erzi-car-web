# Yapılacaklar

## Onay bekleyenler
- [x] **Sipariş/yorum spam sınırı** — `0004_rate_limit.sql` ile eklendi (sipariş: aynı telefon 3/10 dk, toplam 60/10 dk; yorum: ürün başı 5/10 dk, toplam 30/10 dk).
- [ ] **Otomatik yönetici tetikleyicisini kaldırmak.** `erzicar@gmail.com` hesabı yönetici yapıldı; artık
      `on_auth_user_admin` tetikleyicisine gerek yok. Kaldırılırsa yetki yalnızca SQL ile verilebilir.
- [ ] **GitHub'a ilk gönderim** (depo adı/görünürlük kararı sizde) ve **Netlify'a bağlama** (`*.netlify.app` adresinde kontrol).
- [ ] **Canlı alan adı (erzicar.com)** — yalnızca onayla; Wix DNS kayıtları Netlify'a çevrilecek.

## Sizin yapmanız gerekenler
- [ ] Panel testini kendi şifrenizle çalıştırın (şifre koda/sohbete yazılmaz):
      `$env:ADMIN_EMAIL="erzicar@gmail.com"; $env:ADMIN_PASSWORD="..."; npx playwright test admin --project=masaustu-1440`
      Test kendi oluşturduğu deneme ürününü sonunda siler.
- [ ] Supabase → Authentication → Sign In / Providers → "Allow new users to sign up" kapatın; "Confirm email" açık kalsın.
- [ ] **Katalog görsellerini yükleyin:** `.env.local` içine `SUPABASE_SERVICE_ROLE_KEY` ekleyip `node scripts/katalog/upload.mjs` (467 görsel, 182 ürün).
- [ ] **128 yeni katalog ürününe fiyat girin** (panelde “Fiyat girilmedi” etiketi; fiyatsız ürün yayına alınamaz).
- [ ] `docs/katalog-eslesme.md` içindeki şüpheli eşleşmeleri ve olası tekrarları kontrol edin.
- [ ] Yedek: `backup_20261206` şeması (ürün, görsel, araç tabloları). Kontrol sonrası silinebilir.
- [ ] Fiyatları kontrol edin (tümü 6.199 ₺ olarak aktarıldı).
- [ ] Ürün adlarını kontrol edin: "Renault Cupra SUV", "Chery Jaecoo 7", "Peugeot Expert".
- [ ] KVKK, mesafeli satış ve iade metinlerini sağlayın (eski Wix metinleri hazır şablondu, taşınmadı).
- [ ] Ayarlar sayfasında iletişim/adres/çalışma saatlerini doğrulayın.

## Bilinen sınırlamalar
- Supabase projesi Tokyo'da: sayfalar önbellekten hızlı, sipariş gönderme ve panel işlemleri Türkiye'den gecikmeli olabilir.
- Lighthouse kategori sayfasında "meta description" uyarısı veriyor (akışlı meta); gerçek arama motoru botlarına `<head>` içinde gidiyor.
- Netlify'ın Next.js 16 (Cache Components, `proxy.ts`) desteği ilk yüklemede doğrulanmalı.
