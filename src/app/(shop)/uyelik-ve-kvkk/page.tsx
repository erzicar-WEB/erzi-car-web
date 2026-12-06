import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Üyelik ve KVKK Aydınlatma Metni", alternates: { canonical: "/uyelik-ve-kvkk" } };

// Not: Şirket unvanı, adresi ve VERBİS bilgileri işletme tarafından doğrulanıp eklenmelidir (TODO.md).
export default function KvkkPage() {
  return (
    <div className="container-x max-w-[760px] py-10 sm:py-14">
      <h1 className="text-[30px] font-semibold tracking-tight sm:text-[36px]">Üyelik ve KVKK Aydınlatma Metni</h1>
      <div className="mt-6 space-y-5 text-[15.5px] leading-relaxed text-ink/80">
        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında, ERZİ Oto Aksesuar (“ERZİ CAR”) internet sitesinde üye olmanız ve
          sipariş vermeniz sırasında işlenen kişisel verileriniz hakkında sizi bilgilendirmek için hazırlanmıştır.
        </p>
        <section>
          <h2 className="mb-2 text-[18px] font-semibold text-ink">İşlenen veriler</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Kimlik ve iletişim: ad, soyad, e-posta, telefon.</li>
            <li>Teslimat adresi: il, ilçe, mahalle, cadde/sokak, bina ve daire numarası, adres tarifi.</li>
            <li>Sipariş bilgileri: ürünler, tutarlar, ödeme yöntemi ve ödeme durumu, sipariş notları.</li>
            <li>Hesap bilgileri: şifreniz yalnızca şifrelenmiş (geri çevrilemez) olarak saklanır; favorileriniz ve değerlendirmeleriniz.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-2 text-[18px] font-semibold text-ink">Amaçlar ve hukuki sebep</h2>
          <p>
            Verileriniz; siparişinizin alınması, onaylanması, teslim edilmesi, ödeme ve iade işlemleri, size sipariş hakkında bilgi verilmesi ve üyelik
            hesabınızın yönetilmesi amaçlarıyla, KVKK m.5/2-(c) sözleşmenin kurulması ve ifası ile m.5/2-(ç) hukuki yükümlülüklerin yerine getirilmesi
            hukuki sebeplerine dayanılarak işlenir. Ücretsiz kargo için teslimat bilgileriniz kargo firmasıyla paylaşılır.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-[18px] font-semibold text-ink">Saklama ve güvenlik</h2>
          <p>
            Veriler, sitemizin altyapı sağlayıcısının (Supabase) sunucularında, erişimi kullanıcı bazında kısıtlanmış olarak saklanır. Kart bilgisi
            toplanmaz. Siparişlere ait kayıtlar yasal saklama süreleri boyunca tutulur; hesabınızı sildiğinizde profiliniz, kayıtlı adresleriniz ve
            favorileriniz silinir, geçmiş siparişler kişisel hesabınızla ilişkisi kaldırılarak yasal süre boyunca saklanır.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-[18px] font-semibold text-ink">Haklarınız</h2>
          <p>
            KVKK m.11 kapsamında verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme ve işlemeye itiraz etme
            haklarına sahipsiniz. Profil bilgilerinizi ve adreslerinizi Hesabım sayfasından düzeltebilir, hesabınızı Hesap ayarları bölümünden
            silebilirsiniz. Diğer talepleriniz için <Link href="/iletisim" className="text-brand">iletişim sayfasındaki</Link> kanallardan bize ulaşabilirsiniz.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-[18px] font-semibold text-ink">Üyelik koşulları</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Üyelik ücretsizdir; üye olmadan da sipariş verebilirsiniz.</li>
            <li>Hesabınızın şifresini gizli tutmak sizin sorumluluğunuzdadır.</li>
            <li>Değerlendirmeler yayınlanmadan önce incelenir; yanıltıcı veya hakaret içeren içerikler yayınlanmaz.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
