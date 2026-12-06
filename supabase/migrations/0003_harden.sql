-- Güvenlik sıkılaştırma: iç fonksiyonlar API üzerinden çağrılamaz.
-- (Tetikleyiciler çalışmaya devam eder; EXECUTE yetkisi yalnızca doğrudan çağrıyı engeller.)
revoke execute on function public.grant_admin_from_allowlist() from public, anon, authenticated;
revoke execute on function public.fitments_search_trigger() from public, anon, authenticated;
revoke execute on function public.refresh_product_search(uuid) from public, anon, authenticated;
revoke execute on function public.products_search_trigger() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
-- is_admin(): RLS politikalarında kullanıldığı için çağrılabilir kalmalı; yalnızca çağıranın admin olup olmadığını döndürür.
-- create_order(): misafir siparişi için bilinçli olarak açık; fiyatları sunucuda veritabanından hesaplar.
