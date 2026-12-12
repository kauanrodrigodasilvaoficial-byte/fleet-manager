'use client';
import Dexie, { type Table } from 'dexie';

export interface OfflineOp {
  id: string;
  table: string;
  op: 'insert' | 'update' | 'delete';
  payload: Record<string, unknown>;
  idempotency_key: string;
  created_at: string;
  attempts: number;
  last_error?: string;
  status: 'queued' | 'syncing' | 'done' | 'error';
}

export interface CachedRow {
  id: string;
  table: string;
  data: Record<string, unknown>;
  updated_at: string;
}

// Dexie: banco local `fleet-manager` — espelho offline das tabelas + fila de sincronização.
class FleetDB extends Dexie {
  ops!: Table<OfflineOp, string>;
  cache!: Table<CachedRow, string>;
  meta!: Table<{ key: string; value: string }, string>;
  constructor() {
    super('fleet-manager');
    this.version(1).stores({
      ops: 'id, table, status, created_at',
      cache: 'id, table, updated_at',
      meta: 'key',
    });
  }
}

let db: FleetDB | null = null;
export function getDB(): FleetDB {
  if (typeof window === 'undefined') throw new Error('IndexedDB disponível apenas no browser');
  if (!db) db = new FleetDB();
  return db;
}

export function newIdempotencyKey(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function enqueueOp(table: string, op: OfflineOp['op'], payload: Record<string, unknown>): Promise<OfflineOp> {
  const d = getDB();
  const row: OfflineOp = {
    id: crypto.randomUUID(),
    table,
    op,
    payload,
    idempotency_key: (payload.idempotency_key as string) ?? newIdempotencyKey(),
    created_at: new Date().toISOString(),
    attempts: 0,
    status: 'queued',
  };
  await d.ops.add(row);
  return row;
}

export async function pendingOpsCount(): Promise<number> {
  const d = getDB();
  return d.ops.where('status').anyOf(['queued', 'error']).count();
}
