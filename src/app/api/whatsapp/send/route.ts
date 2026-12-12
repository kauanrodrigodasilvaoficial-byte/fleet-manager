import { NextResponse } from 'next/server';
import { sendWhatsApp, templateFor } from '@/lib/whatsapp';

// POST /api/whatsapp/send { to, event, data, template }
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { to?: string; event?: string; data?: Record<string, string | number>; template?: string };
    if (!body.to || !body.event) return NextResponse.json({ error: 'to e event obrigatórios' }, { status: 400 });
    const text = templateFor(body.event, body.data ?? {});
    const result = await sendWhatsApp({ to: body.to, body: text, event: body.event, template: body.template });
    return NextResponse.json({ text, ...result });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

// GET verificação webhook Meta + POST recebimento (interativo: consulta viagens, confirmações)
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');
  if (mode === 'subscribe' && token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: 'verify falhou' }, { status: 403 });
}

export async function PUT(req: Request) {
  // placeholder de processamento inbound — registra e responde com menu interativo
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    received: true,
    reply: 'Fleet Manager: envie VIAGENS para listar suas viagens, OK <codigo> para confirmar recebimento.',
    inbound: body,
  });
}
