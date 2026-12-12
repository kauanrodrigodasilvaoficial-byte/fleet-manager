import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get('hub.mode') === 'subscribe') {
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge') ?? '';
    if (token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) return new NextResponse(challenge);
    return NextResponse.json({ error: 'token inválido' }, { status: 403 });
  }
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({ received: true, reply: 'Fleet Manager: VIAGENS | OK <codigo> | AJUDA', inbound: body });
}
