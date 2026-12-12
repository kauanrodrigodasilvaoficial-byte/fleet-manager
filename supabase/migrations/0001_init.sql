-- Fleet Manager — Migração 0001: schema multiempresa + RLS
-- Executar no Supabase SQL Editor ou via supabase db push.
-- Decisão arquitetural: isolamento por company_id em TODAS as tabelas operacionais,
-- com RLS estrito. Nenhum filtro apenas-visual.

-- ============ EXTENSÕES ============
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============ COMPANIES ============
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cnpj text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ PROFILES (liga auth.users -> companies) ============
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  full_name text not null,
  role text not null default 'motorista'
    check (role in ('admin','gerente','financeiro','manutencao','motorista','custom')),
  -- permissões granulares: view,create,edit,delete,approve,reject,export,admin por módulo
  permissions jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_company_idx on public.profiles(company_id);
create index if not exists profiles_user_idx on public.profiles(user_id);

-- Função helper: empresa do usuário logado
create or replace function public.current_company_id()
returns uuid language sql stable security definer set search_path = public as $$
  select company_id from public.profiles where user_id = auth.uid() limit 1
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where user_id = auth.uid() and role = 'admin' and is_active)
$$;

-- ============ VEHICLES ============
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  plate text not null,
  brand text, model text, manufacture_year int, color text,
  renavam text, chassis text, category text, vehicle_type text,
  load_capacity_kg numeric, fuel_type text,
  odometer_km numeric not null default 0,
  acquired_at date, status text not null default 'disponivel'
    check (status in ('ativo','disponivel','em_viagem','em_manutencao','inativo','vendido')),
  responsible_driver_id uuid,
  photo_urls text[] not null default '{}',
  idempotency_key text not null default '',
  created_by uuid, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, plate)
);
create index if not exists vehicles_company_idx on public.vehicles(company_id);
create index if not exists vehicles_status_idx on public.vehicles(company_id, status);

-- ============ DRIVERS ============
create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  full_name text not null, cpf text, phone text, address text,
  photo_url text, cnh_number text, cnh_category text, cnh_expires_at date,
  documents jsonb not null default '[]'::jsonb,
  status text not null default 'ativo' check (status in ('ativo','afastado','desligado')),
  user_id uuid references auth.users(id) on delete set null,
  idempotency_key text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists drivers_company_idx on public.drivers(company_id);
create index if not exists drivers_cnh_idx on public.drivers(company_id, cnh_expires_at);

-- vehicles.responsible_driver_id -> drivers (add após drivers existir)
do $$ begin
  alter table public.vehicles add constraint vehicles_driver_fk
    foreign key (responsible_driver_id) references public.drivers(id) on delete set null;
exception when duplicate_object then null; end $$;

-- ============ TRIPS ============
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  requested_by uuid references public.profiles(id) on delete set null,
  destination text not null, purpose text,
  starts_at timestamptz not null, ends_at timestamptz,
  requested_vehicle_id uuid references public.vehicles(id) on delete set null,
  budget_limit numeric not null default 0,
  status text not null default 'solicitada'
    check (status in ('solicitada','aguardando_aprovacao','aprovada','rejeitada','em_andamento','concluida','cancelada')),
  odometer_start numeric, odometer_end numeric, distance_km numeric,
  gps_distance_km numeric, gps_track jsonb not null default '[]'::jsonb,
  dashboard_photo_url text,
  idempotency_key text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists trips_company_idx on public.trips(company_id);
create index if not exists trips_vehicle_period_idx on public.trips(vehicle_id, starts_at, ends_at);
create index if not exists trips_status_idx on public.trips(company_id, status);

-- ============ TRIP APPROVALS (histórico) ============
create table if not exists public.trip_approvals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  decided_by uuid references public.profiles(id) on delete set null,
  decision text not null check (decision in ('aprovada','rejeitada','cancelada')),
  reason text, created_at timestamptz not null default now()
);

-- ============ CHECKLISTS ============
create table if not exists public.checklists (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  items jsonb not null default '[]'::jsonb, -- [{key,label,status: ok|problema,notes,photo_url}]
  has_issue boolean not null default false,
  management_decision text, decided_by uuid references public.profiles(id) on delete set null,
  idempotency_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists checklists_company_idx on public.checklists(company_id);

-- ============ FUELINGS ============
create table if not exists public.fuelings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  fueled_at timestamptz not null default now(),
  station text, fuel_type text, liters numeric not null,
  price_per_liter numeric not null, total_value numeric not null,
  odometer_km numeric not null,
  receipt_url text, fueling_type text default 'completo' check (fueling_type in ('completo','parcial')),
  ocr_raw jsonb, ocr_confirmed boolean not null default false,
  flag_suspect boolean not null default false, flag_reason text,
  idempotency_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists fuelings_company_idx on public.fuelings(company_id);
create index if not exists fuelings_vehicle_odo_idx on public.fuelings(vehicle_id, odometer_km);

-- ============ MAINTENANCES ============
create table if not exists public.maintenances (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  kind text not null default 'corretiva' check (kind in ('preventiva','corretiva')),
  service_type text not null, description text,
  workshop text, serviced_at date not null default current_date,
  odometer_km numeric, total_value numeric not null default 0,
  parts jsonb not null default '[]'::jsonb, labor_value numeric not null default 0,
  invoice_url text, photo_urls text[] not null default '{}',
  next_due_km numeric, next_due_at date,
  status text not null default 'concluida' check (status in ('agendada','pendente','em_andamento','concluida','cancelada')),
  reported_by uuid references public.drivers(id) on delete set null,
  idempotency_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists maint_company_idx on public.maintenances(company_id);

-- ============ TIRES ============
create table if not exists public.tires (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  code text not null, brand text, model text, size text,
  acquired_at date, purchase_value numeric not null default 0,
  odometer_start numeric not null default 0, odometer_accum numeric not null default 0,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  position text, status text not null default 'em_uso'
    check (status in ('estoque','em_uso','rodizio','recapagem','reparo','descartado')),
  estimated_life_km numeric not null default 50000,
  wear_pct numeric not null default 0,
  idempotency_key text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, code)
);
create table if not exists public.tire_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  tire_id uuid not null references public.tires(id) on delete cascade,
  from_vehicle_id uuid references public.vehicles(id) on delete set null,
  to_vehicle_id uuid references public.vehicles(id) on delete set null,
  from_position text, to_position text, movement text not null,
  odometer_km numeric, notes text, created_at timestamptz not null default now()
);

-- ============ FINES ============
create table if not exists public.fines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  infraction_code text, authority text,
  issued_at date, due_at date, amount numeric not null default 0,
  status text not null default 'pendente' check (status in ('pendente','paga','em_recurso','recurso_deferido','recurso_indeferido','cancelada')),
  driver_indicated boolean not null default false,
  document_url text, ocr_raw jsonb, ocr_confirmed boolean not null default false,
  idempotency_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists fines_company_idx on public.fines(company_id);

-- ============ DOCUMENTS ============
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null, -- CRLV, CNH, seguro, licenciamento, IPVA, empresarial, outro
  title text not null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  file_url text not null, expires_at date,
  ocr_raw jsonb, ocr_confirmed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists docs_company_idx on public.documents(company_id, expires_at);

-- ============ TRIP EXPENSES ============
create table if not exists public.trip_expenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  trip_id uuid references public.trips(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  category text not null check (category in ('pedagio','alimentacao','estacionamento','hospedagem','outros','combustivel','manutencao')),
  amount numeric not null, spent_at date not null default current_date,
  description text, receipt_url text,
  status text not null default 'pendente' check (status in ('pendente','aprovada','rejeitada','correcao_solicitada','finalizada')),
  idempotency_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists expenses_company_idx on public.trip_expenses(company_id);

-- ============ WASHES ============
create table if not exists public.washes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  washed_at date not null default current_date,
  provider text, wash_type text, amount numeric not null default 0,
  receipt_url text, photo_urls text[] not null default '{}',
  next_due_at date, idempotency_key text not null default '',
  created_at timestamptz not null default now()
);

-- ============ NOTIFICATIONS ============
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  kind text not null, title text not null, body text,
  link text, read_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists notif_user_idx on public.notifications(user_id, read_at);

-- ============ AUDIT LOG ============
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  actor uuid references auth.users(id) on delete set null,
  action text not null, entity text not null, entity_id text,
  diff jsonb, created_at timestamptz not null default now()
);
create index if not exists audit_company_idx on public.audit_log(company_id, created_at desc);

-- ============ WHATSAPP ============
create table if not exists public.whatsapp_config (
  company_id uuid primary key references public.companies(id) on delete cascade,
  phone_number_id text, enabled boolean not null default false,
  events jsonb not null default '{}'::jsonb, templates jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.whatsapp_log (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  to_phone text not null, template text, body text,
  event text, status text not null default 'queued', provider_msg_id text,
  created_at timestamptz not null default now()
);

-- ============ AI USAGE ============
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  provider text not null, model text, tokens_in int not null default 0,
  tokens_out int not null default 0, purpose text, created_at timestamptz not null default now()
);

-- ============ UPDATED_AT TRIGGER ============
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trg_companies on public.companies;
create trigger trg_companies before update on public.companies for each row execute function public.touch_updated_at();
drop trigger if exists trg_profiles on public.profiles;
create trigger trg_profiles before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists trg_vehicles on public.vehicles;
create trigger trg_vehicles before update on public.vehicles for each row execute function public.touch_updated_at();
drop trigger if exists trg_drivers on public.drivers;
create trigger trg_drivers before update on public.drivers for each row execute function public.touch_updated_at();
drop trigger if exists trg_trips on public.trips;
create trigger trg_trips before update on public.trips for each row execute function public.touch_updated_at();
drop trigger if exists trg_tires on public.tires;
create trigger trg_tires before update on public.tires for each row execute function public.touch_updated_at();

-- ============ RLS ============
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.drivers enable row level security;
alter table public.trips enable row level security;
alter table public.trip_approvals enable row level security;
alter table public.checklists enable row level security;
alter table public.fuelings enable row level security;
alter table public.maintenances enable row level security;
alter table public.tires enable row level security;
alter table public.tire_movements enable row level security;
alter table public.fines enable row level security;
alter table public.documents enable row level security;
alter table public.trip_expenses enable row level security;
alter table public.washes enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;
alter table public.whatsapp_config enable row level security;
alter table public.whatsapp_log enable row level security;
alter table public.ai_usage enable row level security;

-- companies: usuário vê apenas a própria empresa
drop policy if exists companies_self on public.companies;
create policy companies_self on public.companies for all to authenticated
  using (id = public.current_company_id()) with check (id = public.current_company_id());

-- profiles: leitura dentro da empresa; admin edita
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (company_id = public.current_company_id());
drop policy if exists profiles_write on public.profiles;
create policy profiles_write on public.profiles for all to authenticated
  using (company_id = public.current_company_id() and public.is_admin())
  with check (company_id = public.current_company_id());

-- padrão operacional: mesma empresa pode tudo (autorização fina ocorre na API por permissões);
-- motorista tem leitura/escrita limitada via API, mas o banco garante o isolamento.
-- Para cada tabela operacional:
drop policy if exists op_vehicles on public.vehicles;
create policy op_vehicles on public.vehicles for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_drivers on public.drivers;
create policy op_drivers on public.drivers for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_trips on public.trips;
create policy op_trips on public.trips for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_approvals on public.trip_approvals;
create policy op_approvals on public.trip_approvals for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_checklists on public.checklists;
create policy op_checklists on public.checklists for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_fuelings on public.fuelings;
create policy op_fuelings on public.fuelings for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_maint on public.maintenances;
create policy op_maint on public.maintenances for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_tires on public.tires;
create policy op_tires on public.tires for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_tiremov on public.tire_movements;
create policy op_tiremov on public.tire_movements for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_fines on public.fines;
create policy op_fines on public.fines for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_docs on public.documents;
create policy op_docs on public.documents for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_exp on public.trip_expenses;
create policy op_exp on public.trip_expenses for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_wash on public.washes;
create policy op_wash on public.washes for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_notif on public.notifications;
create policy op_notif on public.notifications for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_audit on public.audit_log;
create policy op_audit on public.audit_log for select to authenticated
  using (company_id = public.current_company_id());
drop policy if exists op_wcfg on public.whatsapp_config;
create policy op_wcfg on public.whatsapp_config for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_wlog on public.whatsapp_log;
create policy op_wlog on public.whatsapp_log for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());
drop policy if exists op_ai on public.ai_usage;
create policy op_ai on public.ai_usage for all to authenticated
  using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());

-- ============ STORAGE (buckets privados por empresa) ============
-- Criar via Dashboard ou API: buckets `fleet-docs` (privado). Organização de pastas:
-- fleet-docs/{company_id}/vehicles/{id}/..., drivers/{id}/..., trips/{id}/..., docs/...
-- Política exemplo (aplicar no Storage > Policies):
-- (documentada em docs/configuracao-supabase.md)
