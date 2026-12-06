-- 0008: Müşteri hesapları, kayıtlı adresler, sipariş sahipliği ve yapılandırılmış adres.
-- Yönetici yetkisi yalnızca public.admins tablosundadır; müşteri tablolarında rol/yetki alanı yoktur.

-- ───────── Müşteri profili ─────────
create table if not exists public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  first_name text not null default '' check (char_length(first_name) <= 60),
  last_name text not null default '' check (char_length(last_name) <= 60),
  phone text check (phone is null or char_length(phone) <= 30),
  kvkk_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customers_email_idx on public.customers (lower(email));
alter table public.customers enable row level security;

drop policy if exists "customer read own" on public.customers;
drop policy if exists "customer update own" on public.customers;
drop policy if exists "admin read customers" on public.customers;
create policy "customer read own" on public.customers for select using (id = auth.uid());
create policy "customer update own" on public.customers for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin read customers" on public.customers for select using (public.is_admin());

-- Müşteri e-posta, KVKK onay zamanı ve kimlik alanlarını değiştiremez.
create or replace function public.customers_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  new.id := old.id;
  new.email := old.email;
  new.kvkk_accepted_at := old.kvkk_accepted_at;
  new.created_at := old.created_at;
  new.updated_at := now();
  new.first_name := left(trim(new.first_name), 60);
  new.last_name := left(trim(new.last_name), 60);
  return new;
end $$;
drop trigger if exists customers_guard on public.customers;
create trigger customers_guard before update on public.customers for each row execute function public.customers_guard();

-- Kayıt olunca profil oluşturulur (bilgiler kayıt formundaki meta veriden).
create or replace function public.handle_new_customer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.customers (id, email, first_name, last_name, phone, kvkk_accepted_at)
  values (
    new.id, lower(new.email),
    left(coalesce(new.raw_user_meta_data->>'first_name', ''), 60),
    left(coalesce(new.raw_user_meta_data->>'last_name', ''), 60),
    left(new.raw_user_meta_data->>'phone', 30),
    case when (new.raw_user_meta_data->>'kvkk') = 'true' then now() end
  ) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_customer on auth.users;
create trigger on_auth_user_customer after insert on auth.users for each row execute function public.handle_new_customer();

create or replace function public.sync_customer_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.customers set email = lower(new.email) where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_user_email on auth.users;
create trigger on_auth_user_email after update of email on auth.users for each row execute function public.sync_customer_email();

-- ───────── Kayıtlı adresler (il/ilçe tr_districts ile doğrulanır) ─────────
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'Adresim' check (char_length(title) between 1 and 40),
  full_name text not null check (char_length(full_name) between 3 and 100),
  phone text not null check (char_length(regexp_replace(phone, '\D', '', 'g')) between 10 and 13),
  city text not null,
  district text not null,
  neighborhood text not null check (char_length(neighborhood) between 2 and 100),
  street text not null check (char_length(street) between 2 and 150),
  building_no text check (char_length(building_no) <= 20),
  apartment_no text check (char_length(apartment_no) <= 20),
  address_note text check (char_length(address_note) <= 300),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (city, district) references public.tr_districts (city, district)
);
create index if not exists customer_addresses_user_idx on public.customer_addresses (user_id);
alter table public.customer_addresses enable row level security;
drop policy if exists "own addresses" on public.customer_addresses;
drop policy if exists "admin read addresses" on public.customer_addresses;
create policy "own addresses" on public.customer_addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin read addresses" on public.customer_addresses for select using (public.is_admin());

create or replace function public.addresses_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.customer_addresses where user_id = new.user_id) >= 20 then
    raise exception 'En fazla 20 adres kaydedilebilir';
  end if;
  return new;
end $$;
drop trigger if exists addresses_limit on public.customer_addresses;
create trigger addresses_limit before insert on public.customer_addresses for each row execute function public.addresses_limit();

-- ───────── Sipariş sahipliği ve yapılandırılmış adres ─────────
-- Misafir siparişleri user_id = null kalır; eski siparişler e-posta/telefon eşleşmesiyle hesaba bağlanmaz.
alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists email text,
  add column if not exists neighborhood text,
  add column if not exists street text,
  add column if not exists building_no text,
  add column if not exists apartment_no text,
  add column if not exists address_note text;
create index if not exists orders_user_idx on public.orders (user_id);

drop policy if exists "customer read own orders" on public.orders;
drop policy if exists "customer read own order items" on public.order_items;
create policy "customer read own orders" on public.orders for select using (user_id is not null and user_id = auth.uid());
create policy "customer read own order items" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id is not null and o.user_id = auth.uid()));

-- Yeni sipariş fonksiyonu: müşteri bilgileri tek jsonb; il/ilçe doğrulanır; giriş yapılmışsa sahibi atanır.
drop function if exists public.create_order(text, text, text, text, text, text, jsonb, text);
create or replace function public.create_order(p_customer jsonb, p_items jsonb, p_payment text)
returns table (out_order_no text, out_total numeric, out_quote jsonb)
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders; v_q jsonb; v_l jsonb;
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
  if not public.valid_location(v_city, v_district) then raise exception 'Geçerli bir il ve ilçe seçin'; end if;
  if char_length(v_nb) < 2 then raise exception 'Mahalle gerekli'; end if;
  if char_length(v_street) < 2 then raise exception 'Cadde / sokak gerekli'; end if;

  v_addr := concat_ws(', ', v_nb || ' Mah.', v_street, 'No: ' || v_bno, 'D: ' || v_apt, v_anote);
  v_q := public.quote_cart(p_items, p_payment);

  insert into public.orders (customer_name, phone, email, city, district, neighborhood, street, building_no, apartment_no,
                             address_note, address, note, payment_method, user_id,
                             subtotal, normal_total, discount_total, cod_fee_total, shipping_total, total)
  values (left(v_name, 100), left(v_phone, 30), left(v_email, 120), v_city, v_district, left(v_nb, 100), left(v_street, 150),
          v_bno, v_apt, v_anote, left(v_addr, 500), left(nullif(trim(coalesce(p_customer->>'note', '')), ''), 500),
          p_payment, auth.uid(),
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
revoke execute on function public.create_order(jsonb, jsonb, text) from public;
grant execute on function public.create_order(jsonb, jsonb, text) to anon, authenticated;

-- ───────── Hesap silme (yalnızca kendi hesabı; yöneticiler silemez) ─────────
-- Siparişler yasal kayıt olarak kalır (user_id null olur); profil, adres ve favoriler silinir.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Oturum bulunamadı'; end if;
  if public.is_admin() then raise exception 'Yönetici hesabı buradan silinemez'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

revoke execute on function public.handle_new_customer() from public, anon, authenticated;
revoke execute on function public.sync_customer_email() from public, anon, authenticated;
revoke execute on function public.addresses_limit() from public, anon, authenticated;
revoke execute on function public.customers_guard() from public, anon, authenticated;
