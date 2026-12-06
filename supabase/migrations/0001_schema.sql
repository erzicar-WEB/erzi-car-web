-- ERZİ OTO AKSESUAR — veritabanı şeması
-- Supabase SQL Editor'de bir kez çalıştırın (veya `supabase db push`).

create extension if not exists pgcrypto;

-- ───────────────────────── Yardımcılar ─────────────────────────
create or replace function public.tr_normalize(t text)
returns text language sql immutable set search_path = '' as $$
  select lower(translate(coalesce(t, ''), 'İIıŞşĞğÜüÖöÇçÂâÎîÛûë', 'iiissgguuooccaaiiuue'))
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────────────────── Yöneticiler ─────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Yönetici olabilecek e-postalar. Bu listedeki adresle Supabase Auth'ta oluşturulan ve
-- e-postası doğrulanan hesap otomatik olarak yönetici yapılır. Liste yalnızca SQL ile değişir.
create table if not exists public.admin_emails (
  email text primary key check (email = lower(email))
);
insert into public.admin_emails (email) values ('erzicar@gmail.com') on conflict do nothing;

create or replace function public.grant_admin_from_allowlist()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.admin_emails where email = lower(new.email)) then
    insert into public.admins (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_admin on auth.users;
create trigger on_auth_user_admin after insert or update of email_confirmed_at, email on auth.users
  for each row execute function public.grant_admin_from_allowlist();

-- Mevcut doğrulanmış hesaplar için de uygula
insert into public.admins (user_id)
select u.id from auth.users u join public.admin_emails a on a.email = lower(u.email)
where u.email_confirmed_at is not null on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- ───────────────────────── Katalog ─────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  sort int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.vehicle_brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  sort int not null default 0
);

create table if not exists public.vehicle_models (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.vehicle_brands(id) on delete cascade,
  slug text not null,
  name text not null,
  unique (brand_id, slug)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  legacy_slugs text[] not null default '{}',          -- eski Wix adresleri (yönlendirme için)
  name text not null,
  short_description text,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= 0),
  stock int check (stock is null or stock >= 0),           -- null = stok takibi yok (satışta)
  sku text,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  video_url text,
  specs jsonb not null default '[]'::jsonb,                 -- [{"label":"Kalınlık","value":"7 mm"}]
  seo_title text,
  seo_description text,
  sort int not null default 0,
  search_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(is_active);
create index if not exists products_created_idx on public.products(created_at desc);
create index if not exists products_legacy_idx on public.products using gin (legacy_slugs);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text,
  width int,
  height int,
  sort int not null default 0
);
create index if not exists product_images_product_idx on public.product_images(product_id, sort);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,                 -- ör. "Siyah", "Bej"
  color_hex text,                     -- ör. "#111111"
  price numeric(10,2),                -- null = ürün fiyatı
  stock int check (stock is null or stock >= 0),
  sku text,
  sort int not null default 0,
  is_active boolean not null default true
);
create index if not exists product_variants_product_idx on public.product_variants(product_id, sort);

create table if not exists public.product_fitments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  model_id uuid not null references public.vehicle_models(id) on delete cascade,
  year_from int,
  year_to int,                        -- null = günümüze kadar
  unique (product_id, model_id, year_from, year_to)
);
create index if not exists product_fitments_model_idx on public.product_fitments(model_id);

-- Arama metnini otomatik güncelle (ad + marka/model)
create or replace function public.refresh_product_search(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.products p set search_text = public.tr_normalize(
    p.name || ' ' || coalesce(p.sku, '') || ' ' || coalesce((
      select string_agg(b.name || ' ' || m.name, ' ')
      from public.product_fitments f
      join public.vehicle_models m on m.id = f.model_id
      join public.vehicle_brands b on b.id = m.brand_id
      where f.product_id = p.id), ''))
  where p.id = p_id
$$;

create or replace function public.products_search_trigger()
returns trigger language plpgsql set search_path = public as $$
begin
  new.search_text := public.tr_normalize(new.name || ' ' || coalesce(new.sku, '') || ' ' || coalesce((
    select string_agg(b.name || ' ' || m.name, ' ')
    from public.product_fitments f
    join public.vehicle_models m on m.id = f.model_id
    join public.vehicle_brands b on b.id = m.brand_id
    where f.product_id = new.id), ''));
  return new;
end $$;

drop trigger if exists products_search on public.products;
create trigger products_search before insert or update of name, sku on public.products
  for each row execute function public.products_search_trigger();

drop trigger if exists products_updated on public.products;
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

create or replace function public.fitments_search_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_product_search(coalesce(new.product_id, old.product_id));
  return null;
end $$;

drop trigger if exists fitments_search on public.product_fitments;
create trigger fitments_search after insert or update or delete on public.product_fitments
  for each row execute function public.fitments_search_trigger();

-- ───────────────────────── Vitrin & ayarlar ─────────────────────────
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null default 'hero' check (placement in ('hero', 'promo')),
  eyebrow text,
  title text not null,
  subtitle text,
  image_url text,
  cta_label text,
  cta_url text,
  theme text not null default 'light' check (theme in ('light', 'dark')),
  sort int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  author_name text not null check (char_length(author_name) between 2 and 60),
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 5 and 1000),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Siparişler ─────────────────────────
create sequence if not exists public.order_no_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('ERZ' || nextval('public.order_no_seq')),
  customer_name text not null,
  phone text not null,
  city text not null,
  district text,
  address text not null,
  note text,
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled')),
  subtotal numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders(created_at desc);

drop trigger if exists orders_updated on public.orders;
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_name text,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity between 1 and 50)
);

-- Sipariş oluşturma: fiyatlar her zaman veritabanından okunur (istemciye güvenilmez).
create or replace function public.create_order(
  p_customer_name text, p_phone text, p_city text, p_district text,
  p_address text, p_note text, p_items jsonb
) returns table (out_order_no text, out_total numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item jsonb;
  v_product public.products;
  v_variant public.product_variants;
  v_price numeric;
  v_qty int;
  v_total numeric := 0;
begin
  if char_length(trim(coalesce(p_customer_name, ''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then raise exception 'Geçerli bir telefon gerekli'; end if;
  if char_length(trim(coalesce(p_address, ''))) < 10 then raise exception 'Adres gerekli'; end if;
  if char_length(trim(coalesce(p_city, ''))) < 2 then raise exception 'İl gerekli'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'Sepet boş';
  end if;

  insert into public.orders (customer_name, phone, city, district, address, note)
  values (left(trim(p_customer_name), 100), left(trim(p_phone), 30), left(trim(p_city), 60),
          left(trim(p_district), 60), left(trim(p_address), 500), left(trim(p_note), 500))
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(50, coalesce((v_item->>'quantity')::int, 1)));
    select * into v_product from public.products
      where id = (v_item->>'product_id')::uuid and is_active;
    if not found then raise exception 'Ürün artık satışta değil'; end if;
    v_variant := null;
    if v_item ? 'variant_id' and v_item->>'variant_id' is not null then
      select * into v_variant from public.product_variants
        where id = (v_item->>'variant_id')::uuid and product_id = v_product.id and is_active;
      if not found then raise exception 'Seçenek bulunamadı'; end if;
    end if;
    if coalesce(v_variant.stock, v_product.stock) is not null
       and coalesce(v_variant.stock, v_product.stock) < v_qty then
      raise exception 'Stok yetersiz: %', v_product.name;
    end if;
    v_price := coalesce(v_variant.price, v_product.price);
    insert into public.order_items (order_id, product_id, variant_id, product_name, variant_name, unit_price, quantity)
    values (v_order.id, v_product.id, v_variant.id, v_product.name, v_variant.name, v_price, v_qty);
    v_total := v_total + v_price * v_qty;
  end loop;

  update public.orders set subtotal = v_total, total = v_total where id = v_order.id;
  return query select v_order.order_no, v_total;
end $$;

grant execute on function public.create_order(text, text, text, text, text, text, jsonb) to anon, authenticated;

-- ───────────────────────── RLS ─────────────────────────
alter table public.admins enable row level security;
alter table public.admin_emails enable row level security; -- politika yok: istemciden erişilemez
alter table public.categories enable row level security;
alter table public.vehicle_brands enable row level security;
alter table public.vehicle_models enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_fitments enable row level security;
alter table public.banners enable row level security;
alter table public.site_settings enable row level security;
alter table public.reviews enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Herkese açık okuma
create policy "public read categories" on public.categories for select using (is_active or public.is_admin());
create policy "public read brands" on public.vehicle_brands for select using (true);
create policy "public read models" on public.vehicle_models for select using (true);
create policy "public read products" on public.products for select using (is_active or public.is_admin());
create policy "public read images" on public.product_images for select using (true);
create policy "public read variants" on public.product_variants for select using (is_active or public.is_admin());
create policy "public read fitments" on public.product_fitments for select using (true);
create policy "public read banners" on public.banners for select using (is_active or public.is_admin());
create policy "public read settings" on public.site_settings for select using (true);
create policy "public read reviews" on public.reviews for select using (is_approved or public.is_admin());
create policy "public submit review" on public.reviews for insert with check (is_approved = false);

-- Yönetici tam yetki
create policy "admin all categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all brands" on public.vehicle_brands for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all models" on public.vehicle_models for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all fitments" on public.product_fitments for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all banners" on public.banners for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all reviews" on public.reviews for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all order items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());
create policy "admin read admins" on public.admins for select using (user_id = auth.uid());

-- ───────────────────────── Görsel deposu ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/webp', 'image/avif', 'image/jpeg', 'image/png', 'video/mp4'])
on conflict (id) do nothing;

-- Herkese açık bucket: dosyalar genel URL ile okunur; listeleme izni verilmez.
create policy "admin write media" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
create policy "admin update media" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
create policy "admin delete media" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- ───────────────────────── Varsayılan ayarlar ─────────────────────────
insert into public.site_settings (key, value) values
  ('announcement', '{"enabled": true, "text": "Araca özel 8D tam havuzlu paspaslar — WhatsApp ile hızlı sipariş", "url": "/urunler"}'),
  ('contact', '{"whatsapp": "905393398099", "phone": "+90 539 339 8099", "email": "erzicar@gmail.com", "address": "İslambey, Bengialp Sk. No: 3 B, 34275 Arnavutköy / İstanbul", "hours": "Pzt–Cum 08.00–20.00 · Cmt 09.00–19.00 · Paz 09.00–20.00"}'),
  ('social', '{"instagram": "https://www.instagram.com/erzicar", "tiktok": "https://www.tiktok.com/@erzi_car", "youtube": "https://www.youtube.com/@ErziOtoAksesuar"}'),
  ('advantages', '[{"icon": "fit", "title": "Araca özel kalıp", "text": "Her paspas, aracın zemin ölçülerine göre kesilir."}, {"icon": "layers", "title": "7 mm Diamond EVA", "text": "Su geçirmez, koku yapmaz, kolay temizlenir."}, {"icon": "truck", "title": "Türkiye geneli gönderim", "text": "Arnavutköy / İstanbul depomuzdan kargoya verilir."}, {"icon": "chat", "title": "WhatsApp destek", "text": "Aracınıza uygun ürünü birlikte seçelim."}]')
on conflict (key) do nothing;
