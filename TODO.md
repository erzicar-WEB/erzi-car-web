# Yapılacaklar

> **Yayın hazırlığı:** e-posta şablonları, SMTP, gerçek kullanıcı testleri, yasal sayfa eksikleri ve Netlify adımları
> `docs/yayin-hazirligi.md` içinde. Yeni özellik eklenmiyor; kartla ödeme henüz başlamadı.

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
- [ ] **Müşteri üyeliği için Supabase Auth ayarları (V2):**
      • Authentication → Sign In / Providers: "Allow new users to sign up" **açık** kalmalı (müşteri kaydı için), "Confirm email" **açık**.
      • Authentication → URL Configuration: Site URL `https://www.erzicar.com`; Redirect URLs: `http://localhost:3000/auth/callback`, `https://www.erzicar.com/auth/callback` (Netlify önizleme adresi de eklenebilir).
      • SMTP tanımlayın (gereken bilgiler: docs/yayin-hazirligi.md §2; SPF/DKIM için DNS değişikliği sizin onayınızla).
      • Türkçe şablonları yapıştırın: `supabase/templates/` (§1).
      • Gerçek kullanıcı testleri listesi: §4 (testlerde sahte e-posta kullanılmadı).
      • (Varsa) "Leaked password protection" açın.
- [ ] **Yasal sayfalar:** KVKK (kısmi), gizlilik, çerez, teslimat, iade/cayma, mesafeli satış, ön bilgilendirme eksik — gereken şirket bilgileri docs/yayin-hazirligi.md §5. Bilgiler gelmeden yazılmayacak. Sepete sözleşme onay kutusu bu metinlerle birlikte eklenmeli.
- [x] Yorum fotoğrafları onaya kadar özel depoda (0011); doğrulanmış alıcı = teslim edildi + ödeme alındı.
- [ ] Sonra: Google/Apple ile giriş; kart ödemesi (iyzico/PayTR) — `src/lib/payments.ts` arayüzü ve `payments` tablosu hazır, sağlayıcı sözleşmesi ve anahtarlar gerekiyor.
- [x] Katalog görselleri yüklendi (467). `SUPABASE_SERVICE_ROLE_KEY` `.env.local`'den kaldırıldı; script tekrar gerekirse geçici olarak eklenip sonra silinmeli.
- [x] Fiyatlandırma merkezi kurala taşındı (0006): standart 4.700, metal +100, halılı 5.900, kapıda +100; eski 6.199 kaldırıldı.
- [ ] **Kampanya indirim iddiası:** “30 günlük en düşük fiyat” doğrulanana kadar `history_verified=false`; kampanya fiyatı (4.200) uygulanıyor ama üstü çizili fiyat/“500 TL indirim” yazısı gösterilmiyor. Doğrulayınca Panel → Fiyat & Kampanya'dan işaretleyin.
- [ ] **Metal topukluk hangi araçlarda var?** Şu an yalnızca halılı ürünlerde (zorunlu metal). Standart EVA'da metal seçeneğini ürün bazında panelden açın.
- [ ] **34 desensiz ürün** (EVA Darı/beyaz, TPE, El Dikişli, Elmas, 5D vb.): fiyat kuralı belirsiz → pasif. Desen/fiyat kararınız gerekli.
- [ ] **15 kontrol notlu ürün** (panel → Ürünler → “Şüpheli eşleşme”): uyum doğrulanınca notu silip yayına alın.
- [ ] Halılı paspasın gerçek fotoğrafı yok (yalnızca metal topukluk detayı varyant görseli olarak bağlı). Çizgili ve Parlak desenli ürün yok; koleksiyonları gizli.
- [ ] “Türkiye'de tek” ifadesi doğrulanmamış pazarlama iddiası; sitede kullanılmadı.
- [ ] `docs/katalog-eslesme.md` içindeki şüpheli eşleşmeleri ve olası tekrarları kontrol edin.
- [ ] Yedek: `backup_20261206` şeması (ürün, görsel, araç tabloları). Kontrol sonrası silinebilir.
- [ ] Ürün adlarını kontrol edin: "Renault Cupra SUV", "Chery Jaecoo 7", "Peugeot Expert".
- [ ] KVKK, mesafeli satış ve iade metinlerini sağlayın (eski Wix metinleri hazır şablondu, taşınmadı).
- [ ] Ayarlar sayfasında iletişim/adres/çalışma saatlerini doğrulayın.

## Bilinen sınırlamalar
- Supabase projesi Tokyo'da: sayfalar önbellekten hızlı, sipariş gönderme ve panel işlemleri Türkiye'den gecikmeli olabilir.
- Lighthouse kategori sayfasında "meta description" uyarısı veriyor (akışlı meta); gerçek arama motoru botlarına `<head>` içinde gidiyor.
- Netlify'ın Next.js 16 (Cache Components, `proxy.ts`) desteği ilk yüklemede doğrulanmalı.
