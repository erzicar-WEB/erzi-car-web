-- 0012: Tetikleyici fonksiyonu API üzerinden çağrılamaz (yalnızca tetikleyici olarak çalışır).
revoke execute on function public.settings_reprice_trigger() from public, anon, authenticated;
