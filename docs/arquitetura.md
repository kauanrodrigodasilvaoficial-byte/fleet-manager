# Fleet Manager — Arquitetura

## Visão
Next.js App Router (SSR + Server Actions quando necessário), Tailwind, Supabase como backend (Postgres + Auth + Storage), PWA com Service Worker + IndexedDB (Dexie). Offline-first com fila idempotente.

## Por que estas escolhas
- **Next.js 14**: PWA + rotas API (IA/WhatsApp/OCR) no mesmo deploy; hospedagem simples na nuvem (Vercel/Fly/Render).
- **Supabase**: RLS nativo para isolamento multiempresa, Auth pronto, Storage privado por empresa. Alternativa seria Postgres próprio + Ory/Auth.js — maior custo operacional.
- **Dexie**: IndexedDB robusto com índices para `ops` (fila) e `cache` (espelho). `localStorage` só para sessão demo/seed.
- **Zustand**: estado leve sem boilerplate; `useSyncStore` centraliza status de sincronização.
- **Recharts/XLSX/jsPDF**: gráficos e exportações sem backend extra.

## Fluxos críticos
1. **Viagem**: motorista cria (status `aguardando_aprovacao`) → gerente aprova/rejeita (`trip_approvals` audita) → motorista inicia (GPS opt-in) → conclui (hodômetro final, despesas consolidadas, relatórios atualizados).
2. **Abastecimento**: registro PWA → `flagFueling` sinaliza → custos/consumo/relatórios/IA atualizados.
3. **Offline**: sem rede ou sem Supabase → grava em Dexie + `ops: queued` → `online` → `flushQueue()` com upsert por `id` + `idempotency_key`, sem sobrescrever silenciosamente (conflitos: last-write com trilha em `audit_log` — política por tipo documentada no código).

## Segurança
Auth Supabase (JWT) + RLS por `company_id` + checagem de permissão fina na API/UI (`permissions.ts`). XSS: React escapa por padrão + validação Zod. Rate limiting: throttle no Nginx/Vercel + políticas de tentativas na API. Segredos só no servidor (`process.env` sem `NEXT_PUBLIC_`).

## Escalabilidade SaaS
Nova empresa = nova linha em `companies` + `profiles`; RLS garante isolamento sem sharding. Índices por `(company_id, ...)` em todas as tabelas quentes.
