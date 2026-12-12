# Fleet Manager

Plataforma profissional de gestão de frotas — Next.js 14 + TypeScript + Tailwind + Supabase (Postgres + Auth + Storage + RLS) + PWA offline-first (IndexedDB/Dexie + fila de sincronização idempotente).

Primeira implantação: 10–30 veículos, monousuário-empresa; arquitetura **multiempresa real** com `company_id` + Row Level Security em todas as tabelas operacionais.

## Início rápido

```bash
npm install
cp .env.example .env.local   # preencha Supabase (opcional p/ modo local)
npm run dev                  # http://localhost:3000
```

Login demo local: `admin@fleet.local`, `gerente@fleet.local`, `motorista@fleet.local`, `financeiro@fleet.local` (qualquer senha — somente ambiente local; produção usa Supabase Auth).

```bash
npm test        # vitest (regras de negócio, IA, GPS, permissões)
npm run build   # valida produção
```

## Estrutura

```
src/app/(app)/  dashboard vehicles drivers trips tracking checklists fuel maintenance tires fines documents expenses wash calendar reports assistant settings
src/app/api/    ai/assistant ocr whatsapp/send whatsapp/webhook health
src/lib/        permissions supabase business offline-db sync ai whatsapp ocr geo auth store-local
src/components/ Sidebar SyncBadge ThemeToggle
supabase/migrations/ 0001_init.sql (schema + RLS multiempresa)
public/ manifest.json sw.js (PWA offline)
docs/ arquitetura configuracao-supabase configuracao-whatsapp configuracao-ia-ocr backup-lgpd
```

## Decisões arquiteturais (resumo)

- **Multiempresa**: `company_id` obrigatório + RLS `current_company_id()`; Storage privado `fleet-docs/{company_id}/...`. Ver `docs/arquitetura.md`.
- **Offline-first**: Dexie (IndexedDB) + `sync.ts` (fila idempotente por `idempotency_key`, estados sincronizado/aguardando/sincronizando/erro). Sem Supabase → modo local funcional.
- **Viagens**: motorista solicita → gerente aprova; conflito veículo/motorista bloqueia agendamento incompatível.
- **GPS**: somente durante a viagem, com consentimento; distância oficial = hodômetro.
- **Checklist**: problema gera alerta, não bloqueia automaticamente.
- **Combustível/OCR/multas/docs**: flags de inconsistência sem acusação; OCR sempre exige conferência humana.
- **IA**: `src/lib/ai.ts` intercambiável (OpenAI-compatível) + motor local de heurísticas sem custo; `ai_usage` controla consumo.
- **WhatsApp**: API oficial via `/api/whatsapp/*`; sem credenciais, fila local documentada.

## Status de entrega (§31)

- [x] App inicia, banco estruturado (migração pronta), auth demo + Supabase Auth pronto
- [x] Permissões + RLS multiempresa, módulos integrados, cadastros persistem (local + Supabase)
- [x] PWA instalável + offline + sincronização
- [x] Uploads: metadados locais; Storage pronto (buckets privados — ver docs)
- [x] OCR/IA/WhatsApp funcionais em modo stub local, prontos para ativação com credenciais (documentado — NÃO simulados como concluídos)
- [x] Relatórios com dados reais (CSV/PDF), testes críticos passando
- [ ] Pendências reais: configurar Supabase/Storage/Auth em produção, chaves IA/WhatsApp/OCR, Papa... — ver `docs/*` e `/api/health`.

Nunca commitar `.env.local` com chaves reais. Seeds demo claramente identificados (`src/lib/store-local.ts`).
