-- 0010: Ödeme altyapısı hazırlığı. Sipariş durumu (orders.status) ile ödeme durumu (orders.payment_status + payments) ayrıdır.
-- Kart verisi hiçbir zaman bu veritabanında tutulmaz; ileride iyzico/PayTR yalnızca sağlayıcı referansı (provider_ref) ve
-- sağlayıcının imzalı bildirim özeti (raw) ile kaydedilir.

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status = any (array['bekliyor', 'alindi', 'iade', 'basarisiz', 'iptal']));

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('manual_iban', 'cod', 'iyzico', 'paytr')),
  method text not null check (method in ('iban', 'kapida', 'kart')),
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'TRY',
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed', 'refunded', 'cancelled')),
  provider_ref text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_order_idx on public.payments (order_id);
create unique index if not exists payments_provider_ref_uniq on public.payments (provider, provider_ref) where provider_ref is not null;

alter table public.payments enable row level security;
drop policy if exists "admin payments" on public.payments;
drop policy if exists "customer read own payments" on public.payments;
create policy "admin payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy "customer read own payments" on public.payments for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id is not null and o.user_id = auth.uid()));

-- Her yeni sipariş için bekleyen bir ödeme kaydı.
create or replace function public.order_create_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.payments (order_id, provider, method, amount)
  values (new.id, case new.payment_method when 'kapida' then 'cod' else 'manual_iban' end, new.payment_method, coalesce(new.total, 0));
  return new;
end $$;
drop trigger if exists order_create_payment on public.orders;
create trigger order_create_payment after insert on public.orders for each row execute function public.order_create_payment();

-- Panelde ödeme durumu değişince son ödeme kaydı eşitlenir (manuel sağlayıcılar).
create or replace function public.order_sync_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.payments set
    status = case new.payment_status when 'alindi' then 'succeeded' when 'iade' then 'refunded' when 'basarisiz' then 'failed'
                                     when 'iptal' then 'cancelled' else 'pending' end,
    updated_at = now()
  where id = (select id from public.payments where order_id = new.id order by created_at desc limit 1)
    and provider in ('manual_iban', 'cod');
  return new;
end $$;
drop trigger if exists order_sync_payment on public.orders;
create trigger order_sync_payment after update of payment_status on public.orders
  for each row when (old.payment_status is distinct from new.payment_status) execute function public.order_sync_payment();

insert into public.payments (order_id, provider, method, amount)
select o.id, case o.payment_method when 'kapida' then 'cod' else 'manual_iban' end, o.payment_method, coalesce(o.total, 0)
from public.orders o where not exists (select 1 from public.payments p where p.order_id = o.id);

revoke execute on function public.order_create_payment() from public, anon, authenticated;
revoke execute on function public.order_sync_payment() from public, anon, authenticated;
