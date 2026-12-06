// Varsayılan dil: Türkçe. Yeni dil eklemek için aynı anahtarlarla en.ts vb. oluşturup
// src/i18n/index.ts içindeki sözlüklere ekleyin.
export const tr = {
  brand: "ERZİ Oto Aksesuar",
  tagline: "Aracınıza özel, tam oturan oto paspasları",
  nav: { home: "Ana Sayfa", products: "Ürünler", categories: "Kategoriler", finder: "Aracını Seç", about: "Hakkımızda", contact: "İletişim", cart: "Sepet", search: "Ara" },
  search: { placeholder: "Marka, model veya ürün ara", empty: "Sonuç bulunamadı", popular: "Popüler aramalar", all: "Tüm sonuçları gör" },
  product: {
    addToCart: "Sepete Ekle",
    added: "Sepete eklendi",
    buyWhatsapp: "WhatsApp ile Sor",
    inStock: "Stokta",
    outOfStock: "Tükendi",
    lowStock: (n: number) => `Son ${n} adet`,
    fits: "Uyumlu araçlar",
    specs: "Özellikler",
    description: "Ürün açıklaması",
    related: "Bunlar da ilginizi çekebilir",
    color: "Renk",
    quantity: "Adet",
    reviews: "Değerlendirmeler",
  },
  shelves: { sale: "İndirimdeki Ürünler", bestseller: "Çok Satanlar", new: "Yeni Gelenler" },
  cart: { title: "Sepetiniz", empty: "Sepetiniz boş", continue: "Alışverişe devam et", total: "Toplam", checkout: "Siparişi WhatsApp ile Gönder" },
  common: { seeAll: "Tümünü gör", currency: "TRY", loading: "Yükleniyor" },
} as const;

export type Dict = typeof tr;
