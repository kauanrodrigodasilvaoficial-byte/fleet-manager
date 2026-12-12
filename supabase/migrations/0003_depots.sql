-- Fleet Manager — Migração 0003: depósitos + origem/destino por GPS
-- Rotas fixas entre depósitos: a origem e o destino são gravados pela localização.
-- Executar no Supabase SQL Editor após a 0002_trailer.sql.
create table if not exists public.depots (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  address text,
  lat double precision not null,
  lng double precision not null,
  radius_m numeric not null default 300,
  created_at timestamptz not null default now()
);
alter table public.depots enable row level security;
drop policy if exists op_depots on public.depots;
create policy op_depots on public.depots for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());

alter table public.trips add column if not exists origin text;
alter table public.trips add column if not exists origin_lat double precision;
alter table public.trips add column if not exists origin_lng double precision;
alter table public.trips add column if not exists dest_lat double precision;
alter table public.trips add column if not exists dest_lng double precision;
