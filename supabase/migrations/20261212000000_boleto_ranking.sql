-- BOLETO RUN — ranking online (fase 2, opcional)
-- Rode no Supabase SQL Editor quando quiser sair do ranking local para global.
-- Não quebra nada se não rodar: o jogo usa localStorage até lá.

create table if not exists public.boleto_ranking (
  id uuid primary key default gen_random_uuid(),
  apelido text not null check (char_length(apelido) between 2 and 16),
  pontos integer not null check (pontos >= 0 and pontos <= 1000000),
  created_at timestamptz not null default now()
);

alter table public.boleto_ranking enable row level security;

-- Leitura pública, escrita pública (com limite via API). Para v1 simples está ok.
-- Quando tiver abuso, restrinja escrita para authenticated ou via edge function com throttle.
drop policy if exists "leitura publica ranking" on public.boleto_ranking;
create policy "leitura publica ranking"
  on public.boleto_ranking for select
  using (true);

drop policy if exists "escrita publica ranking" on public.boleto_ranking;
create policy "escrita publica ranking"
  on public.boleto_ranking for insert
  with check (true);

create index if not exists idx_boleto_ranking_pontos on public.boleto_ranking (pontos desc);
