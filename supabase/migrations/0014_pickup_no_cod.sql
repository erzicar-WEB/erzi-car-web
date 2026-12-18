-- Kapıda ödeme kaldırıldı: yeni siparişlerde yalnızca IBAN / Havale / EFT.
-- Teslimat yöntemi: kargo (ücretsiz) veya depodan teslim (sipariş başına indirim, varsayılan 150 TL).
-- Eski siparişlerdeki 'kapida' kayıtları olduğu gibi kalır.

alter table public.orders
  add column if not exists delivery_method text not null default 'kargo' check (delivery_method in ('kargo', 'depo')),
  add column if not exists pickup_discount numeric(10,2) not null default 0;

update public.site_settings set value = value || '{"pickup_discount": 150}'::jsonb
where key = 'pricing' and not (value ? 'pickup_discount');

-- "Kapıda ödeme" avantaj kartı → "Depodan teslim"
update public.site_settings
set value = (
  select coalesce(jsonb_agg(
    case when e->>'icon' = 'cash'
      then jsonb_build_object('icon', 'cash', 'title', 'Depodan teslim', 'text', 'Depomuzdan teslim alın; sipariş başına 150 TL indirim kazanın.')
      else e end order by i), '[]'::jsonb)
  from jsonb_array_elements(value) with ordinality as t(e, i))
where key = 'advantages' and jsonb_typeof(value) = 'array';

-- Sepet teklifi (teslimat yöntemiyle). Ürün tutarları eski quote_cart ile hesaplanır.
create or replace function public.quote_cart(p_items jsonb, p_payment text, p_delivery text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_q jsonb; v_pick numeric := 0;
begin
  if p_payment is distinct from 'iban' then raise exception 'Yalnızca Havale / EFT ile ödeme kabul edilmektedir'; end if;
  if p_delivery is null or p_delivery not in ('kargo', 'depo') then raise exception 'Teslimat yöntemi seçin'; end if;
  v_q := public.quote_cart(p_items, 'iban');
  if p_delivery = 'depo' then
    v_pick := least(greatest(coalesce((public.pricing_settings()->>'pickup_discount')::numeric, 150), 0), (v_q->>'subtotal')::numeric);
  end if;
  return v_q || jsonb_build_object('delivery', p_delivery, 'pickup_discount', v_pick, 'cod_fee_total', 0,
                                   'total', (v_q->>'subtotal')::numeric - v_pick);
end $$;
revoke execute on function public.quote_cart(jsonb, text, text) from public;
grant execute on function public.quote_cart(jsonb, text, text) to anon, authenticated;

create or replace function public.create_order(p_customer jsonb, p_items jsonb, p_payment text, p_delivery text)
returns table (out_order_no text, out_total numeric, out_quote jsonb)
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders; v_q jsonb; v_l jsonb;
  v_pickup boolean := p_delivery = 'depo';
  v_name text := trim(coalesce(p_customer->>'name', ''));
  v_phone text := trim(coalesce(p_customer->>'phone', ''));
  v_email text := nullif(lower(trim(coalesce(p_customer->>'email', ''))), '');
  v_city text := trim(coalesce(p_customer->>'city', ''));
  v_district text := trim(coalesce(p_customer->>'district', ''));
  v_nb text := trim(coalesce(p_customer->>'neighborhood', ''));
  v_street text := trim(coalesce(p_customer->>'street', ''));
  v_bno text := left(nullif(trim(coalesce(p_customer->>'building_no', '')), ''), 20);
  v_apt text := left(nullif(trim(coalesce(p_customer->>'apartment_no', '')), ''), 20);
  v_anote text := left(nullif(trim(coalesce(p_customer->>'address_note', '')), ''), 300);
  v_addr text;
begin
  if char_length(v_name) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if char_length(regexp_replace(v_phone, '\D', '', 'g')) < 10 then raise exception 'Geçerli bir telefon gerekli'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Geçerli bir e-posta girin'; end if;
  v_q := public.quote_cart(p_items, p_payment, p_delivery);

  if v_pickup then
    v_city := 'Depodan teslim'; v_district := null; v_nb := null; v_street := null; v_bno := null; v_apt := null; v_anote := null;
    v_addr := 'Depodan teslim alınacak';
  else
    if not public.valid_location(v_city, v_district) then raise exception 'Geçerli bir il ve ilçe seçin'; end if;
    if char_length(v_nb) < 2 then raise exception 'Mahalle gerekli'; end if;
    if char_length(v_street) < 2 then raise exception 'Cadde / sokak gerekli'; end if;
    v_addr := concat_ws(', ', v_nb || ' Mah.', v_street, 'No: ' || v_bno, 'D: ' || v_apt, v_anote);
  end if;

  insert into public.orders (customer_name, phone, email, city, district, neighborhood, street, building_no, apartment_no,
                             address_note, address, note, payment_method, delivery_method, pickup_discount, user_id,
                             subtotal, normal_total, discount_total, cod_fee_total, shipping_total, total)
  values (left(v_name, 100), left(v_phone, 30), left(v_email, 120), v_city, v_district, left(v_nb, 100), left(v_street, 150),
          v_bno, v_apt, v_anote, left(v_addr, 500), left(nullif(trim(coalesce(p_customer->>'note', '')), ''), 500),
          'iban', p_delivery, (v_q->>'pickup_discount')::numeric, auth.uid(),
          (v_q->>'subtotal')::numeric, (v_q->>'normal_total')::numeric, (v_q->>'discount_total')::numeric,
          0, 0, (v_q->>'total')::numeric)
  returning * into v_order;

  for v_l in select * from jsonb_array_elements(v_q->'lines') loop
    insert into public.order_items (order_id, product_id, product_name, variant_name, unit_price, quantity,
                                    normal_price, discount, cod_fee, pattern, color, heel, mat_type, vehicle)
    values (v_order.id, (v_l->>'product_id')::uuid, v_l->>'name',
            concat_ws(' · ', v_l->>'color', v_l->>'heel', v_l->>'mat_type'),
            (v_l->>'unit')::numeric, (v_l->>'quantity')::int,
            (v_l->>'normal')::numeric, (v_l->>'discount')::numeric, 0,
            v_l->>'pattern', v_l->>'color', v_l->>'heel', v_l->>'mat_type', v_l->>'vehicle');
  end loop;
  return query select v_order.order_no, (v_q->>'total')::numeric, v_q;
end $$;
revoke execute on function public.create_order(jsonb, jsonb, text, text) from public;
grant execute on function public.create_order(jsonb, jsonb, text, text) to anon, authenticated;

-- Eski (kapıda ödemeye izin veren) sürümler artık dışarıdan çağrılamaz; yeni fonksiyon içeriden kullanır.
revoke execute on function public.create_order(jsonb, jsonb, text) from public, anon, authenticated;
revoke execute on function public.quote_cart(jsonb, text) from public, anon, authenticated;
