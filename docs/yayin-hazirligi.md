# Yayın hazırlığı (V2 sonrası)

Bu belge canlıya çıkmadan önce **sizin** yapmanız / sağlamanız gerekenleri toplar. Şirket bilgileri bilinçli olarak
doldurulmadı; doğru bilgileri siz verdiğinizde sayfalara eklenir.

---

## 1. E-posta şablonları (Supabase → Authentication → Emails)

Hazır şablonlar: `supabase/templates/`. Her dosyanın içeriğini ilgili şablonun **Message body** alanına yapıştırın.

| Şablon (Supabase) | Dosya | Konu (Subject) |
|---|---|---|
| Confirm signup | `confirm-signup.html` | `ERZİ — E-posta adresinizi doğrulayın` |
| Reset password | `reset-password.html` | `ERZİ — Şifre yenileme bağlantınız` |
| Change email address | `change-email.html` | `ERZİ — Yeni e-posta adresinizi onaylayın` (sitede e-posta değiştirme ekranı yok; yedek olarak) |

Bağlantılar `{{ .RedirectTo }}&token_hash=…` biçimindedir: doğrulama, bağlantının açıldığı cihazdan bağımsız çalışır
(`/auth/callback` bunu işler). **Önkoşul:** Authentication → URL Configuration → Redirect URLs listesinde
`https://www.erzicar.com/auth/callback` (ve test için `http://localhost:3000/auth/callback`) bulunmalı; yoksa Supabase
Site URL'ye düşer ve bağlantı bozulur.

## 2. SMTP için gerekenler

Supabase'in yerleşik e-posta servisi yalnızca deneme içindir (saatte çok az e-posta, yalnızca proje ekibine gönderim
kısıtı olabilir). Canlıda **Authentication → Emails → SMTP Settings** doldurulmalı. Bana / panele girmeniz gerekenler:

- **Gönderen adresi:** ör. `bildirim@erzicar.com` (alan adınıza ait bir adres önerilir; Gmail adresiyle gönderim
  teslim edilebilirlik sorunları yaratır).
- **Gönderen adı:** `ERZİ Oto Aksesuar`
- **SMTP sunucusu (host), port** (genelde 587 / STARTTLS veya 465 / SSL), **kullanıcı adı**, **şifre/API anahtarı**.
  Şifre yalnızca Supabase paneline girilir; koda, `.env`'e veya sohbete yazılmaz.
- **Alan adı doğrulaması:** SMTP sağlayıcısı SPF/DKIM (ve önerilen DMARC) DNS kayıtları ister. Bu **erzicar.com DNS'inde
  değişiklik** demektir → sizin onayınız ve DNS erişiminiz gerekir.
- **Sağlayıcı seçimi sizde.** Ücretsiz katmanı olan transactional e-posta servisleri var (güncel limit ve koşullarını
  sağlayıcının sitesinden kontrol edin). Alan adınızda e-posta barındırıyorsanız onun SMTP bilgileri de kullanılabilir.
- Ardından **Authentication → Rate Limits** bölümünde e-posta gönderim sınırını makul bir değere çıkarın.

## 3. Yetki kontrolü (son durum)

- Tüm `public` tablolarında RLS açık. Yazma politikaları: yorum gönderme (onaysız olarak zorlanır), üyenin kendi profili
  (kimlik/e-posta/KVKK alanları tetikleyiciyle kilitli), kendi adresleri, kendi favorileri, kendi yorumunu silme.
  Diğer tüm yazmalar yalnızca `is_admin()`.
- `admins` tablosuna API üzerinden yazılamaz. Otomatik yönetici tetikleyicisi yalnızca **e-postası doğrulanmış** bir
  hesap **eklendiğinde** çalışır; normal üyelik kaydında e-posta doğrulanmamış olduğundan müşteri yönetici olamaz.
- `delete_my_account` yöneticiyi reddeder; müşteri yalnızca kendini silebilir.
- Genel çağrılabilen fonksiyonlar yalnızca bilerek açık olanlar: `quote_cart`, `create_order`, `review_stats`,
  `pricing_settings`, `campaign_discount`, `is_admin`. Tetikleyici fonksiyonları API'ye kapalı (0012).
- Yorum fotoğrafları özel depoda; yalnızca yönetici imzalı bağlantıyla görür; onayda herkese açık kopya oluşur (0011).
- **Öneri (Supabase panelinden):** Authentication → Password security → "Leaked password protection"
  (planınızda varsa) açın.

## 4. Gerçek kullanıcıyla test edilmesi gerekenler

Testlerde sahte e-posta kullanılmadı; aşağıdakileri SMTP kurulduktan sonra **kendi ikinci e-posta adresinizle** deneyin:

1. Üye ol → doğrulama e-postası geliyor mu, Türkçe şablon görünüyor mu, bağlantı `/hesabim`'e götürüyor mu?
   (Bağlantıyı başka bir cihazda/telefonda açmayı da deneyin.)
2. Doğrulamadan giriş → “doğrulanmadı” mesajı ve “tekrar gönder” düğmesi.
3. Şifremi unuttum → e-posta → yeni şifre → yeni şifreyle giriş.
4. Hesabım → profil düzenle, adres ekle/düzenle/sil, varsayılan adres.
5. Üye olarak sipariş → sepette kayıtlı adresi seç → sipariş “Siparişlerim”de görünüyor mu? (Panelden sonra silin.)
6. Misafir olarak favori ekle → giriş yap → favoriler hesaba taşındı mı?
7. Üye olarak fotoğraflı değerlendirme → panelde fotoğraf önizlemesi → onayla → ürün sayfasında fotoğraf görünüyor mu;
   “Yayından kaldır” sonrası fotoğraf adresi artık açılmıyor mu?
8. Siparişi panelden “Teslim edildi” + “Ödeme alındı” yap → aynı üyenin o ürüne yazdığı **yeni** değerlendirmede
   “Doğrulanmış alıcı” etiketi çıkıyor mu?
9. Hesabı sil → tekrar giriş yapılamıyor mu?
10. Telefonda (iOS Safari + Android Chrome) il/ilçe seçimi ve klavye davranışı.
11. Yönetici hesabıyla: Müşteriler, Yorumlar, Siparişler (üye filtresi) sayfaları; yönetici hesabıyla `/hesabim` açılınca
    müşteri verisi karışmıyor mu?

## 5. Yasal sayfalar — eksikler

Mevcut: `/uyelik-ve-kvkk` (genel bilgilendirme, şirket bilgisi yok), `/hakkimizda`, `/iletisim`.
Aşağıdakiler **eksik** ve doğru bilgiler sizden gelmeden yazılmamalı (bir hukukçu kontrolü önerilir):

| Sayfa | Durum | İçin gereken bilgiler |
|---|---|---|
| Satıcı bilgileri (tüm yasal sayfalarda) | Yok | Ticari unvan / ad-soyad (şahıs şirketi), açık adres, telefon, e-posta, MERSİS no veya vergi dairesi + vergi no, (varsa) KEP adresi |
| KVKK aydınlatma metni | Kısmi | Veri sorumlusunun kimliği ve adresi, başvuru yöntemi (e-posta/posta), VERBİS kaydı (yükümlüyse), yurt dışına aktarım bilgisi (Supabase sunucusu Tokyo; Netlify) |
| Gizlilik politikası | Yok | KVKK metniyle birleştirilebilir |
| Çerez politikası | Yok | Sitede reklam/analitik çerezi yok; yalnızca oturum çerezleri (Supabase giriş) ve tarayıcı depolaması (sepet, favoriler). Bu nedenle onay bandı zorunlu görünmüyor, ama bilgilendirme sayfası olmalı. Ürün videoları `youtube-nocookie` ile gömülüyor. |
| Teslimat ve kargo | Yok | Kargo firması, hazırlık/teslim süresi, kargo ücreti (şu an “ücretsiz”), teslim alırken hasar kontrolü |
| İade ve cayma hakkı | Yok | 14 günlük cayma hakkı süreci, iade adresi, iade kargo ücretinin kimde olduğu, para iadesi süresi ve yöntemi (IBAN / kapıda ödeme iadesi), kişiye özel üretilen ürünler için istisna olup olmadığı (araca özel paspas — hukukçuya danışın) |
| Mesafeli satış sözleşmesi | Yok | Satıcı bilgileri + ürün, fiyat, ödeme, teslimat, cayma, uyuşmazlıkta yetkili merci |
| Ön bilgilendirme formu | Yok | Mesafeli satış yönetmeliği gereği siparişten **önce** gösterilmeli |

**Sipariş akışında da eksik:** Ön bilgilendirme formu ve mesafeli satış sözleşmesinin sepette okunup onaylanması
(onay kutusu) ve sözleşmenin müşteriye kalıcı veri saklayıcıyla (ör. e-posta) iletilmesi. Şu an sipariş WhatsApp ile
onaylanıyor; metinler hazır olunca sepet formuna onay kutusu eklenmesi gerekir (sizin onayınızla).
Ayrıca e-ticaret yapan işletmeler için **ETBİS kaydı** yükümlülüğünü kontrol edin.

## 6. Netlify yapılandırması

- `netlify.toml`: `npm run build`, yayın klasörü `.next`, Node 22 (Next.js 16 için yeterli). Netlify'ın Next.js
  adaptörü otomatik kurulur; ek eklenti/ücretli servis yok.
- **Ortam değişkenleri** (Netlify → Site configuration → Environment variables):
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.
  İlk yayında, alan adı bağlanana kadar `NEXT_PUBLIC_SITE_URL`'yi `https://<site-adı>.netlify.app` yapın ve bu adresi
  Supabase Redirect URLs listesine ekleyin (`https://<site-adı>.netlify.app/auth/callback`).
  `SUPABASE_SERVICE_ROLE_KEY` **eklenmez**.
- Güvenlik başlıkları `next.config.ts` içinde (HSTS, nosniff, frame, referrer, permissions).
- `robots.txt`: panel, sepet, hesap ve giriş sayfaları dizine kapalı.
- İlk yayında `*.netlify.app` adresinde kontrol edilecekler: `proxy.ts` yönlendirmeleri (eski Wix `/product-page/…` 301,
  `/admin` ve `/hesabim` koruması), görsel optimizasyonu, panelden yapılan bir değişikliğin siteye yansıması
  (önbellek etiketleri), sipariş → WhatsApp akışı.
- Canlı alan adı (erzicar.com) **onayınız olmadan bağlanmayacak.**
