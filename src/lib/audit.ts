// Auditoria local: registra criações/alterações/exclusões com usuário e horário.
// Com Supabase, o canônico é a tabela audit_log; aqui vale para o modo local/demo.

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: 'criar' | 'editar' | 'excluir';
  entity: string;
  entityId: string;
  detail: string;
}

const KEY = 'fleet.audit.v1';
const MAX = 500;
const mem: AuditEntry[] = [];

function describeRow(table: string, row: Record<string, unknown>): string {
  const pick = (row.plate ?? row.full_name ?? row.code ?? row.title ?? row.destination ?? row.name ?? row.id) as unknown;
  return `${table}:${String(pick ?? '').slice(0, 60)}`;
}

function currentActor(): string {
  try {
    if (typeof window === 'undefined') return 'sistema';
    const raw = localStorage.getItem('fleet.session.v1');
    if (!raw) return 'visitante';
    const s = JSON.parse(raw) as { name?: string; role?: string };
    return `${s.name ?? '?'} (${s.role ?? '?'})`;
  } catch {
    return 'sistema';
  }
}

export function auditLog(action: AuditEntry['action'], entity: string, entityId: string, detail = ''): void {
  const entry: AuditEntry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    actor: currentActor(),
    action,
    entity,
    entityId: String(entityId),
    detail: detail.slice(0, 200),
  };
  mem.unshift(entry);
  if (mem.length > MAX) mem.length = MAX;
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as AuditEntry[]) : [];
    arr.unshift(entry);
    localStorage.setItem(KEY, JSON.stringify(arr.slice(0, MAX)));
  } catch {
    /* ambiente sem storage (testes): mantém só memória */
  }
}

export function listAudit(limit = 100): AuditEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (JSON.parse(raw) as AuditEntry[]).slice(0, limit);
  } catch {
    /* ignore */
  }
  return mem.slice(0, limit);
}

export { describeRow };
