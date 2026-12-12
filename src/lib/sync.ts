'use client';
import { create } from 'zustand';
import { getBrowserClient, isSupabaseConfigured } from './supabase';
import { getActiveCompanyId } from './company';
import { enqueueOp, getDB, pendingOpsCount } from './offline-db';

export type SyncState = 'sincronizado' | 'aguardando' | 'sincronizando' | 'erro';

/** Fotos (photo_*) ficam só no aparelho. Antes de enviar ao Supabase, remove. */
function stripLocalFields<T extends Record<string, unknown>>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) if (!k.startsWith('photo_')) clean[k] = v;
  return clean as T;
}

interface SyncStore {
  state: SyncState;
  pending: number;
  lastSyncAt: string | null;
  lastError: string | null;
  refresh: () => Promise<void>;
  save: (table: string, row: Record<string, unknown>) => Promise<{ id: string; offline: boolean }>;
}

// Store global offline-first:
// - tenta Supabase quando configurado e online;
// - caso contrário persiste em IndexedDB ( Dexie ) e enfileira para sincronização posterior.
// - IDs: uuid v4 cliente (idempotentes via idempotency_key).
export const useSyncStore = create<SyncStore>((set, get) => ({
  state: 'sincronizado',
  pending: 0,
  lastSyncAt: null,
  lastError: null,

  refresh: async () => {
    try {
      const n = await pendingOpsCount().catch(() => 0);
      set({ pending: n, state: n > 0 ? 'aguardando' : get().state === 'sincronizando' ? 'sincronizando' : 'sincronizado' });
    } catch { /* SSR */ }
  },

  save: async (table, row) => {
    const id = (row.id as string) ?? crypto.randomUUID();
    const payload = { ...row, id, company_id: getActiveCompanyId(), idempotency_key: (row.idempotency_key as string) ?? `${Date.now()}-${id.slice(0, 8)}` };
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    const sb = getBrowserClient();

    if (sb && online && isSupabaseConfigured()) {
      try {
        set({ state: 'sincronizando' });
        const { error } = await sb.from(table).upsert(stripLocalFields(payload), { onConflict: 'id' });
        if (error) throw error;
        // espelha no cache local
        try {
          const d = getDB();
          await d.cache.put({ id: `${table}:${id}`, table, data: payload, updated_at: new Date().toISOString() });
        } catch { /* ignore */ }
        set({ state: 'sincronizado', lastSyncAt: new Date().toISOString(), lastError: null });
        void get().refresh();
        return { id, offline: false };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await enqueueOp(table, 'insert', payload);
        set({ state: 'erro', lastError: msg });
        void get().refresh();
        return { id, offline: true };
      }
    }

    // modo offline / sem Supabase: IndexedDB
    try {
      const d = getDB();
      await d.cache.put({ id: `${table}:${id}`, table, data: payload, updated_at: new Date().toISOString() });
    } catch { /* SSR */ }
    await enqueueOp(table, 'insert', payload).catch(() => undefined);
    set({ state: 'aguardando' });
    void get().refresh();
    return { id, offline: true };
  },
}));

/** Tenta enviar a fila quando a conexão voltar (idempotente). */
export async function flushQueue(): Promise<{ sent: number; failed: number }> {
  const sb = getBrowserClient();
  if (!sb || !isSupabaseConfigured()) return { sent: 0, failed: 0 };
  const d = getDB();
  const ops = await d.ops.where('status').anyOf(['queued', 'error']).sortBy('created_at');
  let sent = 0, failed = 0;
  useSyncStore.setState({ state: ops.length ? 'sincronizando' : 'sincronizado' });
  for (const op of ops.slice(0, 100)) {
    try {
      await d.ops.update(op.id, { status: 'syncing' });
      if (op.op === 'delete') {
        const { error } = await sb.from(op.table).delete().eq('id', (op.payload as { id: string }).id);
        if (error) throw error;
      } else {
        const { error } = await sb.from(op.table).upsert(stripLocalFields({ ...(op.payload as Record<string, unknown>), company_id: getActiveCompanyId() }), { onConflict: 'id' });
        if (error) throw error;
      }
      await d.ops.update(op.id, { status: 'done' });
      sent++;
    } catch (e) {
      await d.ops.update(op.id, {
        status: 'error',
        attempts: op.attempts + 1,
        last_error: e instanceof Error ? e.message : String(e),
      });
      failed++;
    }
  }
  // limpa concluídos antigos
  await d.ops.where('status').equals('done').delete().catch(() => undefined);
  const pending = await pendingOpsCount().catch(() => 0);
  useSyncStore.setState({
    pending,
    state: failed > 0 ? 'erro' : pending > 0 ? 'aguardando' : 'sincronizado',
    lastSyncAt: sent ? new Date().toISOString() : useSyncStore.getState().lastSyncAt,
  });
  return { sent, failed };
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void flushQueue());
}
