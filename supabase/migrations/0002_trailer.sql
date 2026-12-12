-- Fleet Manager — Migração 0002: carreta por viagem
-- O cavalo é fixo por motorista; a carreta varia por viagem (trips.trailer_id).
-- Executar no Supabase SQL Editor após a 0001_init.sql.
alter table public.trips add column if not exists trailer_id uuid references public.vehicles(id) on delete set null;
create index if not exists trips_trailer_idx on public.trips(trailer_id);
-- RLS: a tabela trips já possui política operacional por company_id (0001); a nova
-- coluna é coberta pela mesma política. Carretas são vehicles com vehicle_type = 'Carreta'.
