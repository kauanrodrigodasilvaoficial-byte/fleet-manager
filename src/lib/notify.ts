// Central de notificações (modo local).
// Cada criação/aprovação/rejeição relevante gera um aviso com link direto.
// Sem Supabase: fica no aparelho. Com Supabase: espelhar via tabela notifications.

export interface AppNotification {
  id: string;
  at: string;
  kind: string;
  title: string;
  body?: string;
  link?: string;
  read?: boolean;
}

const KEY = 'fleet.notifications.v1';
const MAX = 100;

function mem(): AppNotification[] {
  return [];
}

export function loadNotifications(): AppNotification[] {
  try {
    if (typeof window === 'undefined') return mem();
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as AppNotification[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function persist(list: AppNotification[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* ignore */
  }
  try {
    window.dispatchEvent(new Event('fleet:notify'));
  } catch {
    /* ignore */
  }
}

export function pushNotification(n: Omit<AppNotification, 'id' | 'at'>): void {
  if (typeof window === 'undefined') return;
  const item: AppNotification = {
    ...n,
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()),
    at: new Date().toISOString(),
  };
  persist([item, ...loadNotifications()]);
}

export function markAllRead(): void {
  persist(loadNotifications().map((n) => ({ ...n, read: true })));
}

export function unreadCount(): number {
  return loadNotifications().filter((n) => !n.read).length;
}

/** Atalho com os campos mais usados. */
export function notify(n: { kind: string; title: string; link?: string; body?: string }): void {
  pushNotification(n);
}
