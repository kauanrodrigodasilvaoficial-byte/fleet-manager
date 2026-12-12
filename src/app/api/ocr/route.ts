import { NextResponse } from 'next/server';
import { runOcr } from '@/lib/ocr';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { kind?: 'recibo_combustivel' | 'multa' | 'documento'; textHint?: string; fileName?: string };
    const result = await runOcr(body.kind ?? 'documento', { textHint: body.textHint, fileName: body.fileName });
    return NextResponse.json({ ...result, message: 'Conferência humana obrigatória antes de confirmar (ocr_confirmed=false).' });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
