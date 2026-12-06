-- Üretici kataloğu (PDF) içe aktarımı için:
-- 1) Görsel türü: 'paspas' (ürün/kapak görseli) veya 'arac' (araç fotoğrafı; yalnızca galeride).
--    Ürün kartı ilk 'paspas' görselini kullanır; yoksa varsayılan yer tutucu gösterilir.
alter table public.product_images
  add column if not exists kind text not null default 'paspas' check (kind in ('paspas', 'arac'));

-- 2) Fiyatı girilmemiş (0 TL) ürün yayına alınamaz; müşteriye yanlış fiyat gösterilmez.
alter table public.products
  drop constraint if exists products_active_needs_price;
alter table public.products
  add constraint products_active_needs_price check (price > 0 or not is_active);
