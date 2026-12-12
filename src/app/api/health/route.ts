import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: 'Fleet Manager',
    time: new Date().toISOString(),
    integrations: {
      supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('xyzcompany')),
      ai: Boolean(process.env.AI_API_KEY),
      whatsapp: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
      ocr: Boolean(process.env.OCR_API_KEY),
    },
  });
}
