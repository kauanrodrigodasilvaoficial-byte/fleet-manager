import { NextResponse } from 'next/server';
import { askAssistant } from '@/lib/ai';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { question?: string; snapshot?: Parameters<typeof askAssistant>[1] };
    if (!body.question) return NextResponse.json({ error: 'question obrigatória' }, { status: 400 });
    const snapshot = body.snapshot ?? { vehicles: [], fuelings: [], maintenances: [], expenses: [], tires: [], fines: [] };
    const answer = await askAssistant(body.question, snapshot);
    return NextResponse.json({ answer });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
