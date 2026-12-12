// OCR intercambiável (§13/§16/§17): interface única, conferência humana obrigatória.
// Padrão: stub local (sem dependência externa). Provedor de nuvem via OCR_API_* quando configurado.
// NUNCA considerar dado extraído como definitivo sem confirmação (ocr_confirmed=false até revisão).

export interface OcrResult {
  raw: Record<string, unknown>;
  suggested: Record<string, string | number>;
  confidence: number; // 0..1
  needsReview: true;
  provider: string;
}

export async function runOcr(kind: 'recibo_combustivel' | 'multa' | 'documento', input: { textHint?: string; fileName?: string }): Promise<OcrResult> {
  const apiKey = process.env.OCR_API_KEY ?? '';
  const apiUrl = process.env.OCR_API_URL ?? '';
  if (!apiKey || !apiUrl) {
    return {
      provider: 'stub-local',
      confidence: 0.3,
      needsReview: true,
      raw: { kind, fileName: input.fileName ?? null, hint: input.textHint ?? null, note: 'OCR em nuvem não configurado. Preencha manualmente e confirme.' },
      suggested: suggestFromHint(input.textHint ?? ''),
    };
  }
  // Provedor genérico REST: POST {image/file} -> JSON. Adaptar conforme docs/configuracao-ocr.md
  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ kind, ...input }),
    });
    if (!res.ok) throw new Error(`OCR HTTP ${res.status}`);
    const raw = await res.json() as Record<string, unknown>;
    return { provider: 'cloud', confidence: 0.75, needsReview: true, raw, suggested: coerce(raw) };
  } catch (e) {
    return {
      provider: 'fallback-local',
      confidence: 0.3,
      needsReview: true,
      raw: { error: e instanceof Error ? e.message : String(e) },
      suggested: suggestFromHint(input.textHint ?? ''),
    };
  }
}

function suggestFromHint(hint: string): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  const money = hint.match(/R?\$?\s?(\d{1,6}[.,]\d{2})/);
  if (money) out.total_value = Number(money[1].replace('.', '').replace(',', '.'));
  const liters = hint.match(/(\d{1,4}[.,]\d{1,3})\s?L/i);
  if (liters) out.liters = Number(liters[1].replace(',', '.'));
  const plate = hint.match(/\b[A-Z]{3}[0-9][A-Z0-9][0-9]{2}\b/i);
  if (plate) out.plate = plate[0].toUpperCase();
  return out;
}

function coerce(raw: Record<string, unknown>): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' || typeof v === 'number') out[k] = v;
  }
  return out;
}
