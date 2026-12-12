# Backup, retenção e LGPD

- **Backup**: Supabase PITR diário + `pg_dump` semanal para Storage externo; retenção 30 dias; restore testado mensalmente (runbook no painel do provedor).
- **Minimização**: CPF/CNH completos só onde exigido; IA e logs nunca exibem documento completo.
- **Acesso**: RLS + matriz `permissions.ts`; motorista vê só o autorizado; auditoria em `audit_log` (criações/alterações/exclusões/aprovações/financeiro).
- **Retenção/exclusão**: documentos com `expires_at`; exclusão de dados pessoais mediante solicitação (anonimiza `profiles`/`drivers`, preserva agregados financeiros anonimizados).
- **Fotos/comprovantes**: Storage privado por empresa, URLs temporárias; validação de tipo/tamanho no upload.
