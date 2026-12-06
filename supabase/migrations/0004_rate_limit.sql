-- Spam sınırı: herkese açık sipariş ve yorum eklemeyi zamana göre sınırlar.
-- Sipariş: aynı telefondan 10 dakikada en fazla 3, toplamda 10 dakikada en fazla 60.
-- Yorum: aynı üründe 10 dakikada en fazla 5, toplamda 10 dakikada en fazla 30 (yöneticiler hariç).

create or replace function public.limit_order_rate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_phone text := regexp_replace(coalesce(new.phone, ''), '\D', '', 'g');
begin
  if (select count(*) from public.orders
      where created_at > now() - interval '10 minutes'
        and regexp_replace(phone, '\D', '', 'g') = v_phone) >= 3
     or (select count(*) from public.orders where created_at > now() - interval '10 minutes') >= 60 then
    raise exception 'Çok fazla sipariş denemesi. Lütfen birkaç dakika sonra tekrar deneyin veya WhatsApp’tan yazın.';
  end if;
  return new;
end $$;

drop trigger if exists orders_rate_limit on public.orders;
create trigger orders_rate_limit before insert on public.orders
  for each row execute function public.limit_order_rate();

create or replace function public.limit_review_rate()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if (select count(*) from public.reviews
      where created_at > now() - interval '10 minutes' and product_id is not distinct from new.product_id) >= 5
     or (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Çok fazla yorum gönderildi. Lütfen daha sonra tekrar deneyin.';
  end if;
  return new;
end $$;

drop trigger if exists reviews_rate_limit on public.reviews;
create trigger reviews_rate_limit before insert on public.reviews
  for each row execute function public.limit_review_rate();

create index if not exists reviews_created_idx on public.reviews(created_at desc);

revoke execute on function public.limit_order_rate() from public, anon, authenticated;
revoke execute on function public.limit_review_rate() from public, anon, authenticated;
