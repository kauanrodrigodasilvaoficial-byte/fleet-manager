-- Fleet Manager — Migração 0004: tempo de execução da manutenção
-- Permite registrar quantas horas durou cada serviço e comparar com a meta.
alter table public.maintenances add column if not exists duration_h numeric;
