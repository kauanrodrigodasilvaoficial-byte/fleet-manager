# IA + OCR

## IA (`src/lib/ai.ts`, `/api/ai/assistant`)
- Provedor intercambiável OpenAI-compatível: `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`.
- Sem chave: motor local `analyzeLocal()` (gastos anormais, km/L, top custos, pneus, multas) — zero custo, zero invenção (declara fonte).
- Com chave: mesma interface, com system prompt restrito ao snapshot + "sem dados suficientes quando aplicável" + sem alterações sem autorização.
- Controle: `ai_usage` (tokens/propósito) + `AI_MAX_MONTHLY_CALLS`; respeita permissões do usuário (snapshot já filtrado por empresa/perfil).

## OCR (`src/lib/ocr.ts`, `/api/ocr`)
- `OCR_PROVIDER=tesseract|cloud`, `OCR_API_KEY`, `OCR_API_URL`.
- Padrão stub local: sugere `total_value/liters/plate` via regex do `textHint`.
- **Regra inegociável**: `ocr_confirmed=false` até revisão humana (multas, documentos, recibos).
