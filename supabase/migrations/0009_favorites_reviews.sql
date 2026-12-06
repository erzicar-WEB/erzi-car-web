-- 0009: Favoriler, mevcut yorum sisteminin geliştirilmesi (üye, doğrulanmış alıcı, fotoğraf).

-- ───────── Favoriler ─────────
create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.favorites enable row level security;
drop policy if exists "own favorites" on public.favorites;
create policy "own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.favorites_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.favorites where user_id = new.user_id) >= 300 then
    raise exception 'Favori sınırına ulaşıldı';
  end if;
  return new;
end $$;
drop trigger if exists favorites_limit on public.favorites;
create trigger favorites_limit before insert on public.favorites for each row execute function public.favorites_limit();

-- ───────── Yorumlar (mevcut tablo genişletildi) ─────────
alter table public.reviews
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists verified_purchase boolean not null default false,
  add column if not exists photo_url text;
-- Bir üye aynı ürüne yalnızca bir değerlendirme yazabilir.
create unique index if not exists reviews_user_product_uniq on public.reviews (user_id, product_id) where user_id is not null;
create index if not exists reviews_product_idx on public.reviews (product_id) where is_approved;

drop policy if exists "own reviews read" on public.reviews;
drop policy if exists "own reviews delete" on public.reviews;
create policy "own reviews read" on public.reviews for select using (user_id is not null and user_id = auth.uid());
create policy "own reviews delete" on public.reviews for delete using (user_id is not null and user_id = auth.uid());

-- Sunucu tarafı kurallar: onay her zaman admin'de; doğrulanmış alıcı etiketi yalnızca gerçek satın almadan;
-- fotoğraf yalnızca üyenin kendi klasöründen.
create or replace function public.reviews_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if public.is_admin() then return new; end if;
  new.user_id := v_uid;
  new.is_approved := false;
  new.created_at := now();
  new.verified_purchase := v_uid is not null and new.product_id is not null and exists (
    select 1 from public.orders o join public.order_items i on i.order_id = o.id
    where o.user_id = v_uid and i.product_id = new.product_id
      and (o.status in ('paid', 'shipped', 'delivered') or o.payment_status = 'alindi')
  );
  if new.photo_url is not null and (v_uid is null or position(('/storage/v1/object/public/review-photos/' || v_uid::text || '/') in new.photo_url) = 0) then
    new.photo_url := null;
  end if;
  -- Aynı içerikli tekrar yorum (misafir dahil) engellenir.
  if exists (select 1 from public.reviews where product_id is not distinct from new.product_id and lower(trim(comment)) = lower(trim(new.comment))) then
    raise exception 'Bu değerlendirme zaten gönderildi.';
  end if;
  return new;
end $$;
drop trigger if exists reviews_before_insert on public.reviews;
create trigger reviews_before_insert before insert on public.reviews for each row execute function public.reviews_before_insert();

-- Puan özeti (yalnızca onaylı yorumlar)
create or replace function public.review_stats(p_product uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'count', count(*),
    'average', coalesce(round(avg(rating)::numeric, 1), 0),
    'dist', jsonb_build_object('1', count(*) filter (where rating = 1), '2', count(*) filter (where rating = 2), '3', count(*) filter (where rating = 3),
                               '4', count(*) filter (where rating = 4), '5', count(*) filter (where rating = 5))
  ) from public.reviews where is_approved and product_id = p_product
$$;
grant execute on function public.review_stats(uuid) to anon, authenticated;

-- ───────── Yorum fotoğrafları (tür ve boyut sınırı bucket düzeyinde) ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "member upload review photo" on storage.objects;
drop policy if exists "member delete own review photo" on storage.objects;
drop policy if exists "admin delete review photo" on storage.objects;
create policy "member upload review photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "member delete own review photo" on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "admin delete review photo" on storage.objects for delete
  using (bucket_id = 'review-photos' and public.is_admin());

revoke execute on function public.favorites_limit() from public, anon, authenticated;
revoke execute on function public.reviews_before_insert() from public, anon, authenticated;
