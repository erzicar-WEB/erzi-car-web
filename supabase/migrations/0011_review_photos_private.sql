-- 0011: Yorum fotoğrafları onaydan önce gizli; doğrulanmış alıcı yalnızca tamamlanmış ve ödemesi alınmış siparişle.
--  • review-photos (özel): üye yalnızca kendi klasörüne yükler; okuma yalnızca admin (imzalı URL ile önizleme).
--  • review-photos-public (herkese açık): yalnızca admin onaylarken kopyalar; onay kaldırılınca silinir.
--  • reviews.photo_path = özel dosya yolu; reviews.photo_url = yalnızca onaylı yorumun herkese açık kopyası.

update storage.buckets set public = false where id = 'review-photos';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos-public', 'review-photos-public', true, 2097152, array['image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/webp'];

drop policy if exists "admin read review photo" on storage.objects;
create policy "admin read review photo" on storage.objects for select
  using (bucket_id = 'review-photos' and public.is_admin());
drop policy if exists "admin write public review photo" on storage.objects;
create policy "admin write public review photo" on storage.objects for insert
  with check (bucket_id = 'review-photos-public' and public.is_admin());
drop policy if exists "admin delete public review photo" on storage.objects;
create policy "admin delete public review photo" on storage.objects for delete
  using (bucket_id = 'review-photos-public' and public.is_admin());
drop policy if exists "member delete own public review photo" on storage.objects;
create policy "member delete own public review photo" on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos-public' and (storage.foldername(name))[1] = auth.uid()::text);

alter table public.reviews add column if not exists photo_path text;

create or replace function public.reviews_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if public.is_admin() then return new; end if;
  new.user_id := v_uid;
  new.is_approved := false;
  new.created_at := now();
  -- Tamamlanmış gerçek satın alım: teslim edilmiş VE ödemesi alınmış sipariş (iptal/ödenmemiş sayılmaz).
  new.verified_purchase := v_uid is not null and new.product_id is not null and exists (
    select 1 from public.orders o join public.order_items i on i.order_id = o.id
    where o.user_id = v_uid and i.product_id = new.product_id
      and o.status = 'delivered' and o.payment_status = 'alindi'
  );
  -- Herkese açık adres yalnızca admin onayıyla oluşur.
  new.photo_url := null;
  -- Özel dosya yalnızca üyenin kendi yüklediği nesne olabilir.
  if new.photo_path is not null and (v_uid is null or not exists (
      select 1 from storage.objects s where s.bucket_id = 'review-photos' and s.name = new.photo_path
        and s.owner_id = v_uid::text and (storage.foldername(s.name))[1] = v_uid::text)) then
    new.photo_path := null;
  end if;
  if exists (select 1 from public.reviews where product_id is not distinct from new.product_id and lower(trim(comment)) = lower(trim(new.comment))) then
    raise exception 'Bu değerlendirme zaten gönderildi.';
  end if;
  return new;
end $$;
revoke execute on function public.reviews_before_insert() from public, anon, authenticated;
