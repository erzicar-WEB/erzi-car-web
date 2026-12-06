-- ERZİ CAR fiyatlandırma ve varyasyon sistemi
-- Fiyat kuralları tek yerde: site_settings 'pricing' ve 'campaign'. Ürün fiyatı (products.price) bu kurallardan
-- tetikleyiciyle hesaplanır; sipariş tutarı yalnızca sunucuda (quote_cart / create_order) hesaplanır.

-- ───────────── Ayarlar ─────────────
insert into public.site_settings (key, value) values
  ('pricing', '{"standard": 4700, "metal_add": 100, "carpet": 5900, "cod_fee": 100}'),
  ('campaign', '{"name": "Kışa Özel 500 TL İndirim", "amount": 500, "starts_at": "2026-12-06T00:00:00+03:00", "ends_at": "2027-02-28T23:59:59+03:00", "active": true, "history_verified": false}')
on conflict (key) do nothing;

-- ───────────── Ürün özellikleri ─────────────
alter table public.products
  add column if not exists pattern text check (pattern in ('cizgili', 'diamond', 'pirinc', 'parlak')),
  add column if not exists colors text[] not null default '{siyah}' check (colors <@ array['siyah', 'bej'] and cardinality(colors) > 0),
  add column if not exists heels text[] not null default '{plastik}' check (heels <@ array['plastik', 'metal'] and cardinality(heels) > 0),
  add column if not exists mat_types text[] not null default '{standart}' check (mat_types <@ array['standart', 'halili'] and cardinality(mat_types) > 0),
  add column if not exists custom_price numeric(10,2) check (custom_price is null or custom_price > 0),
  add column if not exists review_note text;

-- Görseli belirli bir varyasyona bağlamak için (boş = tüm varyasyonlar)
alter table public.product_images
  add column if not exists color text check (color in ('siyah', 'bej')),
  add column if not exists mat_type text check (mat_type in ('standart', 'halili'));

-- ───────────── Fiyat fonksiyonları ─────────────
create or replace function public.pricing_settings() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select value from public.site_settings where key = 'pricing'),
                  '{"standard": 4700, "metal_add": 100, "carpet": 5900, "cod_fee": 100}'::jsonb)
$$;

-- Kampanya indirimi (TL/set). Süre dışında veya pasifken 0 → fiyatlar otomatik normale döner.
create or replace function public.campaign_discount(p_at timestamptz default now()) returns numeric
language sql stable security definer set search_path = public as $$
  select case
    when c is not null and coalesce((c->>'active')::boolean, false)
     and (coalesce(c->>'starts_at', '') = '' or p_at >= (c->>'starts_at')::timestamptz)
     and (coalesce(c->>'ends_at', '') = '' or p_at <= (c->>'ends_at')::timestamptz)
    then greatest(0, coalesce((c->>'amount')::numeric, 0)) else 0 end
  from (select (select value from public.site_settings where key = 'campaign') as c) s
$$;

-- Ürünün liste (normal, standart + plastik topuk) fiyatı. Deseni doğrulanmamış ürün 0 → yayına alınamaz.
create or replace function public.products_price_trigger() returns trigger
language plpgsql set search_path = public as $$
begin
  new.price := case when new.pattern is null then 0
                    else coalesce(new.custom_price, (public.pricing_settings()->>'standard')::numeric) end;
  new.compare_at_price := null; -- üzeri çizili fiyat yalnızca doğrulanmış kampanyada, hesaplanarak gösterilir
  return new;
end $$;

-- Fiyat ayarı değişince tüm ürünler yeniden fiyatlanır
create or replace function public.settings_reprice_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.key = 'pricing' then
    update public.products set price = price where pattern is not null;
  end if;
  return null;
end $$;

-- Tek satırın birim fiyatı
create or replace function public.line_price(p public.products, p_mat text, p_heel text, p_at timestamptz default now())
returns table (normal numeric, discount numeric, unit numeric)
language plpgsql stable security definer set search_path = public as $$
declare s jsonb := public.pricing_settings(); v_normal numeric; v_disc numeric;
begin
  if p.pattern is null then raise exception 'Bu ürünün fiyatı henüz belirlenmedi'; end if;
  if not (p_mat = any (p.mat_types)) then raise exception 'Seçilen paspas tipi bu araç için mevcut değil'; end if;
  if p_mat = 'halili' then
    v_normal := (s->>'carpet')::numeric;               -- halılı ürünler zaten metal topukludur
  else
    if not (p_heel = any (p.heels)) then raise exception 'Seçilen topukluk bu araç için mevcut değil'; end if;
    v_normal := coalesce(p.custom_price, (s->>'standard')::numeric)
              + case when p_heel = 'metal' then (s->>'metal_add')::numeric else 0 end;
  end if;
  v_disc := least(public.campaign_discount(p_at), v_normal);
  return query select v_normal, v_disc, v_normal - v_disc;
end $$;

-- Sepet teklifi: istemciden yalnızca ürün, seçenek ve adet alınır; tutarlar burada hesaplanır.
create or replace function public.quote_cart(p_items jsonb, p_payment text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_item jsonb; v_p public.products; v_qty int; v_color text; v_heel text; v_mat text;
  v_lp record; v_cod numeric; v_lines jsonb := '[]'::jsonb; v_vehicle text;
  v_normal_total numeric := 0; v_disc_total numeric := 0; v_sub numeric := 0; v_sets int := 0;
begin
  if p_payment not in ('iban', 'kapida') then raise exception 'Ödeme yöntemi seçin'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'Sepet boş';
  end if;
  v_cod := case when p_payment = 'kapida' then (public.pricing_settings()->>'cod_fee')::numeric else 0 end;
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(50, coalesce((v_item->>'quantity')::int, 1)));
    select * into v_p from public.products where id = (v_item->>'product_id')::uuid and is_active;
    if not found then raise exception 'Ürün artık satışta değil'; end if;
    v_color := coalesce(nullif(v_item->>'color', ''), 'siyah');
    v_mat := coalesce(nullif(v_item->>'mat_type', ''), 'standart');
    v_heel := case when v_mat = 'halili' then 'metal' else coalesce(nullif(v_item->>'heel', ''), 'plastik') end;
    if not (v_color = any (v_p.colors)) then raise exception 'Seçilen renk bu araç için mevcut değil: %', v_p.name; end if;
    if v_p.stock is not null and v_p.stock < v_qty then raise exception 'Stok yetersiz: %', v_p.name; end if;
    select * into v_lp from public.line_price(v_p, v_mat, v_heel);
    select string_agg(b.name || ' ' || m.name || coalesce(' ' || f.year_from || case when f.year_to is null then '+' when f.year_to <> f.year_from then '-' || f.year_to else '' end, ''), ', ')
      into v_vehicle
      from public.product_fitments f join public.vehicle_models m on m.id = f.model_id join public.vehicle_brands b on b.id = m.brand_id
      where f.product_id = v_p.id;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_p.id, 'slug', v_p.slug, 'name', v_p.name, 'vehicle', v_vehicle,
      'pattern', v_p.pattern, 'color', v_color, 'heel', v_heel, 'mat_type', v_mat, 'quantity', v_qty,
      'normal', v_lp.normal, 'discount', v_lp.discount, 'unit', v_lp.unit, 'cod_fee', v_cod,
      'line_total', (v_lp.unit + v_cod) * v_qty);
    v_normal_total := v_normal_total + v_lp.normal * v_qty;
    v_disc_total := v_disc_total + v_lp.discount * v_qty;
    v_sub := v_sub + v_lp.unit * v_qty;
    v_sets := v_sets + v_qty;
  end loop;
  return jsonb_build_object(
    'payment', p_payment, 'lines', v_lines, 'normal_total', v_normal_total, 'discount_total', v_disc_total,
    'subtotal', v_sub, 'cod_fee_total', v_cod * v_sets, 'shipping', 0, 'total', v_sub + v_cod * v_sets,
    'history_verified', coalesce(((select value from public.site_settings where key = 'campaign')->>'history_verified')::boolean, false));
end $$;

-- ───────────── Siparişler ─────────────
alter table public.orders
  add column if not exists payment_method text not null default 'iban' check (payment_method in ('iban', 'kapida')),
  add column if not exists payment_status text not null default 'bekliyor' check (payment_status in ('bekliyor', 'alindi', 'iade')),
  add column if not exists normal_total numeric(10,2),
  add column if not exists discount_total numeric(10,2) not null default 0,
  add column if not exists cod_fee_total numeric(10,2) not null default 0,
  add column if not exists shipping_total numeric(10,2) not null default 0;

alter table public.order_items
  add column if not exists normal_price numeric(10,2),
  add column if not exists discount numeric(10,2) not null default 0,
  add column if not exists cod_fee numeric(10,2) not null default 0,
  add column if not exists pattern text,
  add column if not exists color text,
  add column if not exists heel text,
  add column if not exists mat_type text,
  add column if not exists vehicle text;

drop function if exists public.create_order(text, text, text, text, text, text, jsonb);
create or replace function public.create_order(
  p_customer_name text, p_phone text, p_city text, p_district text,
  p_address text, p_note text, p_items jsonb, p_payment text
) returns table (out_order_no text, out_total numeric, out_quote jsonb)
language plpgsql security definer set search_path = public as $$
declare v_order public.orders; v_q jsonb; v_l jsonb;
begin
  if char_length(trim(coalesce(p_customer_name, ''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then raise exception 'Geçerli bir telefon gerekli'; end if;
  if char_length(trim(coalesce(p_address, ''))) < 10 then raise exception 'Adres gerekli'; end if;
  if char_length(trim(coalesce(p_city, ''))) < 2 then raise exception 'İl gerekli'; end if;
  v_q := public.quote_cart(p_items, p_payment);

  insert into public.orders (customer_name, phone, city, district, address, note, payment_method,
                             subtotal, normal_total, discount_total, cod_fee_total, shipping_total, total)
  values (left(trim(p_customer_name), 100), left(trim(p_phone), 30), left(trim(p_city), 60),
          left(trim(p_district), 60), left(trim(p_address), 500), left(trim(p_note), 500), p_payment,
          (v_q->>'subtotal')::numeric, (v_q->>'normal_total')::numeric, (v_q->>'discount_total')::numeric,
          (v_q->>'cod_fee_total')::numeric, 0, (v_q->>'total')::numeric)
  returning * into v_order;

  for v_l in select * from jsonb_array_elements(v_q->'lines') loop
    insert into public.order_items (order_id, product_id, product_name, variant_name, unit_price, quantity,
                                    normal_price, discount, cod_fee, pattern, color, heel, mat_type, vehicle)
    values (v_order.id, (v_l->>'product_id')::uuid, v_l->>'name',
            concat_ws(' · ', v_l->>'color', v_l->>'heel', v_l->>'mat_type'),
            (v_l->>'unit')::numeric + (v_l->>'cod_fee')::numeric, (v_l->>'quantity')::int,
            (v_l->>'normal')::numeric, (v_l->>'discount')::numeric, (v_l->>'cod_fee')::numeric,
            v_l->>'pattern', v_l->>'color', v_l->>'heel', v_l->>'mat_type', v_l->>'vehicle');
  end loop;
  return query select v_order.order_no, (v_q->>'total')::numeric, v_q;
end $$;

revoke execute on function public.create_order(text, text, text, text, text, text, jsonb, text) from public;
revoke execute on function public.quote_cart(jsonb, text) from public;
revoke execute on function public.line_price(public.products, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.quote_cart(jsonb, text) to anon, authenticated;

-- ───────────── Katalog sınıflandırması (ad ve PDF kayıtlarına göre) ─────────────
alter table public.products drop constraint if exists products_active_needs_price;

update public.products set pattern = 'pirinc' where name ilike '%8D Tam Havuzlu Pirinç Desen%';
update public.products set pattern = 'diamond' where name ilike '%8D Diamond EVA%' or name ilike '%8D Tam Havuzlu Diamond%';

update public.products set review_note = 'Ürün tipi fiyat listesinde yok (desen/malzeme doğrulanmalı)' where pattern is null;
update public.products set review_note = 'Şüpheli eşleşme: PDF’te Renault Duster, kayıtta Dacia Duster' where sku = 'KAT-013';
update public.products set review_note = 'Şüpheli eşleşme: PDF’te Dacia Dokker, kayıtta Renault Dokker' where sku = 'KAT-159';
update public.products set review_note = 'Olası tekrar: Renault Clio 4 2018 (KAT-018) ile aynı araç' where slug = 'renault-clio-2018-8d-tam-havuzlu-pirinc-desen-oto-paspas';
update public.products set review_note = 'Olası tekrar: Kia Sportage 2018 (KAT-053) ile çakışan yıl aralığı' where slug = 'kia-sportage-2018-2020-8d-tam-havuzlu-pirinc-desen-oto-paspas';
update public.products set review_note = 'Olası tekrar: Fiat Doblo 2017 (KAT-094) / 2023 (KAT-093) ile çakışan yıl aralığı' where slug = 'fiat-doblo-2017-2023-8d-tam-havuzlu-pirinc-desen-oto-paspas';
update public.products set review_note = 'PDF’te model yılı yok' where sku in ('KAT-028', 'KAT-042', 'KAT-083', 'KAT-124', 'KAT-173', 'KAT-174', 'KAT-175');
update public.products set review_note = 'Model adı doğrulanmalı (PDF: SEAT CUPRA HYBRID / GAS)' where sku in ('KAT-100', 'KAT-101');
update public.products set review_note = 'Yalnızca sürücü ve yolcu (ön) seti olabilir; ürün tipi ve fiyat doğrulanmalı' where sku = 'KAT-114';

-- Halılı ürünler: yalnızca bu 11 araç (model yılıyla birlikte); tamamı metal topuklu
update public.products set mat_types = '{standart,halili}'
 where sku in ('KAT-137', 'KAT-130', 'KAT-129', 'KAT-117', 'KAT-115', 'KAT-111', 'KAT-106', 'KAT-071', 'KAT-070', 'KAT-047', 'KAT-003');
-- Bej: yalnızca BMW F30, BMW F10, Škoda Superb 2015
update public.products set colors = '{siyah,bej}' where sku in ('KAT-178', 'KAT-179', 'KAT-088');

-- Yayın: deseni ve uyumluluğu doğrulanmış ürünler aktif, inceleme gerekenler pasif
update public.products set is_active = (pattern is not null and review_note is null);

drop trigger if exists products_price on public.products;
create trigger products_price before insert or update on public.products
  for each row execute function public.products_price_trigger();
update public.products set price = price;

drop trigger if exists settings_reprice on public.site_settings;
create trigger settings_reprice after insert or update on public.site_settings
  for each row execute function public.settings_reprice_trigger();

alter table public.products add constraint products_active_needs_price check (price > 0 or not is_active);

-- Varyasyona özel gerçek görseller (kullanıcının sağladığı fotoğraflar, “renk/detay örneği” olarak)
insert into public.product_images (product_id, url, alt, width, height, sort, kind, color)
select p.id, '/images/bej-8d-paspas-seti.webp', 'Bej renk örneği – 8D paspas seti', null, null, 90, 'paspas', 'bej'
  from public.products p where p.sku in ('KAT-178', 'KAT-179', 'KAT-088')
   and not exists (select 1 from public.product_images i where i.product_id = p.id and i.color = 'bej');
insert into public.product_images (product_id, url, alt, width, height, sort, kind, mat_type)
select p.id, '/images/siyah-metal-topukluk.webp', 'Metal topukluk detayı', null, null, 91, 'paspas', 'halili'
  from public.products p where 'halili' = any (p.mat_types)
   and not exists (select 1 from public.product_images i where i.product_id = p.id and i.mat_type = 'halili');
