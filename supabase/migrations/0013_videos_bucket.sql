-- Ana sayfa videoları: herkese açık "videos" deposu (en fazla 50 MB, yalnızca video). Yalnızca admin yükler/siler.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin write videos" on storage.objects;
drop policy if exists "admin update videos" on storage.objects;
drop policy if exists "admin delete videos" on storage.objects;
create policy "admin write videos" on storage.objects for insert with check (bucket_id = 'videos' and public.is_admin());
create policy "admin update videos" on storage.objects for update using (bucket_id = 'videos' and public.is_admin());
create policy "admin delete videos" on storage.objects for delete using (bucket_id = 'videos' and public.is_admin());
