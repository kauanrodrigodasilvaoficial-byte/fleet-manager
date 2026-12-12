// Integração WhatsApp Business — API oficial (Meta Cloud) com provedor intercambiável.
// Sem credenciais: fila local + log documentado (nunca finge envio).

export interface WhatsAppPayload {
  to: string;
  body: string;
  event: string;
  template?: string;
}

export async function sendWhatsApp(p: WhatsAppPayload): Promise<{ queued: boolean; providerId?: string; reason: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN ?? '';
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? '';
  const apiUrl = process.env.WHATSAPP_API_URL ?? 'https://graph.facebook.com/v20.0';
  if (!token || !phoneId) {
    return { queued: true, reason: 'Sem credenciais WHATSAPP_* — mensagem registrada localmente (whatsapp_log) para envio posterior. Ver docs/configuracao-whatsapp.md.' };
  }
  try {
    const res = await fetch(`${apiUrl}/${phoneId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: p.to,
        type: 'text',
        text: { body: p.body.slice(0, 4000), preview_url: false },
      }),
    });
    const json = await res.json() as { messages?: { id: string }[]; error?: { message: string } };
    if (!res.ok) throw new Error(json.error?.message ?? `WhatsApp HTTP ${res.status}`);
    return { queued: false, providerId: json.messages?.[0]?.id, reason: 'Enviado via API oficial.' };
  } catch (e) {
    return { queued: true, reason: `Falha no envio, mantido na fila: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export function templateFor(event: string, data: Record<string, string | number>): string {
  const map: Record<string, (d: typeof data) => string> = {
    viagem_solicitada: (d) => `Fleet Manager: nova viagem solicitada para ${d.destination} em ${d.starts_at}. Aguardando aprovação.`,
    viagem_aprovada: (d) => `Fleet Manager: viagem para ${d.destination} APROVADA. Veículo ${d.plate ?? ''}.`,
    viagem_rejeitada: (d) => `Fleet Manager: viagem para ${d.destination} REJEITADA. Motivo: ${d.reason ?? '—'}.`,
    checklist_problema: (d) => `Fleet Manager: checklist com PROBLEMA no veículo ${d.plate ?? ''}: ${d.item ?? ''}. Aguardando decisão da gestão.`,
    documento_vencendo: (d) => `Fleet Manager: documento ${d.title ?? ''} vence em ${d.expires_at ?? ''}.`,
    multa_nova: (d) => `Fleet Manager: nova multa registrada (${d.code ?? ''}) — ${d.amount ?? ''}.`,
    despesa_pendente: (d) => `Fleet Manager: despesa de ${d.amount ?? ''} aguardando aprovação.`,
  };
  return (map[event] ?? ((d) => `Fleet Manager: evento ${event} — ${JSON.stringify(d)}`))(data);
}
