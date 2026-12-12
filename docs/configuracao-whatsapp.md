# WhatsApp Business (API oficial)

Sem credenciais o sistema **não finge envio**: `sendWhatsApp()` registra em `whatsapp_log` (status `queued`) e orienta configuração.

## Ativação (Meta Cloud API)
1. https://developers.facebook.com → app → WhatsApp → obtenha `PHONE_NUMBER_ID` + token de acesso.
2. Preencha `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_URL`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
3. Webhook: `POST/GET /api/whatsapp/webhook` (verificação Meta + inbound interativo: VIAGENS, OK <codigo>, AJUDA).
4. Painel em Configurações → WhatsApp: eventos, modelos (`templateFor()`), destinatários, histórico (`whatsapp_log`).

Provedores compatíveis (Twilio/Evolution): ajuste `WHATSAPP_PROVIDER` + adaptador em `src/lib/whatsapp.ts` (interface única).
Respeitar opt-in, templates aprovados e limites da plataforma.
