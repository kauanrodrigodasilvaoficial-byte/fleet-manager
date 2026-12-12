'use client';
import { create } from 'zustand';
import { auditLog, describeRow } from './audit';
import { getActiveCompanyId } from './company';

// Store local (localStorage) — espelho funcional quando Supabase não está configurado.
// Quando Supabase estiver ativo, as telas gravam via useSyncStore; este store mantém leitura imediata demo.

export interface Vehicle { id: string; plate: string; brand: string; model: string; manufacture_year?: number; color?: string; vehicle_type?: string; fuel_type?: string; odometer_km: number; status: string; /** Motorista fixo do cavalo */ responsible_driver_id?: string | null }
export interface Driver { id: string; full_name: string; phone?: string; cnh_category?: string; cnh_expires_at?: string; status: string }
export interface Trip { id: string; destination: string; purpose?: string; vehicle_id?: string | null; trailer_id?: string | null; driver_id?: string | null; starts_at: string; ends_at?: string | null; status: string; budget_limit: number; odometer_start?: number; odometer_end?: number; origin?: string | null; origin_lat?: number | null; origin_lng?: number | null; dest_lat?: number | null; dest_lng?: number | null }
export interface Depot { id: string; name: string; address?: string; lat: number; lng: number; radius_m: number }
export interface Fueling { id: string; vehicle_id: string; trip_id?: string | null; fuel_type?: string; liters: number; total_value: number; price_per_liter: number; odometer_km: number; fueled_at: string; station?: string; photo_data?: string | null; flag_reason?: string | null }
export interface Maintenance { id: string; vehicle_id: string; service_type: string; kind: string; total_value: number; serviced_at: string; status: string }
export interface Tire { id: string; code: string; brand?: string; position?: string; wear_pct: number; status: string; vehicle_id?: string | null }
export interface Fine { id: string; vehicle_id?: string | null; driver_id?: string | null; infraction_code?: string; amount: number; status: string; due_at?: string }
export interface Doc { id: string; title: string; kind: string; expires_at?: string; file_url?: string }
export interface Expense { id: string; trip_id?: string; category: string; amount: number; spent_at: string; status: string; description?: string; photo_data?: string | null }
export interface Wash { id: string; vehicle_id: string; washed_at: string; provider?: string; amount: number }

interface FleetState {
  vehicles: Vehicle[];
  drivers: Driver[];
  trips: Trip[];
  fuelings: Fueling[];
  maintenances: Maintenance[];
  tires: Tire[];
  fines: Fine[];
  docs: Doc[];
  depots: Depot[];
  expenses: Expense[];
  washes: Wash[];
  hydrated: boolean;
  hydrate: () => void;
  clearAll: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  add: (table: string, row: any) => void;
  update: (table: 'vehicles' | 'drivers' | 'trips' | 'fuelings' | 'maintenances' | 'tires' | 'fines' | 'docs' | 'expenses' | 'washes' | 'depots', id: string, patch: Record<string, unknown>) => void;
  remove: (table: 'vehicles' | 'drivers' | 'trips' | 'depots', id: string) => void;
}

const LS_BASE = 'fleet.local.v1';

/** Cada empresa tem seu próprio banco local (isolamento multiempresa). */
function storeKey(): string {
  const cid = getActiveCompanyId();
  return cid === 'local' ? LS_BASE : `${LS_BASE}:${cid}`;
}

/** Vínculo inicial motorista fixo -> cavalo (empresa usa motoristas fixos). */
const FIXED_SEED: Record<string, string> = { 'v-1': 'd-1', 'v-2': 'd-2' };

const SEED: Pick<FleetState, 'vehicles' | 'drivers' | 'trips' | 'fuelings' | 'maintenances' | 'tires' | 'fines' | 'docs' | 'expenses' | 'washes' | 'depots'> = {
  vehicles: [
    { id: 'v-1', plate: 'ABC1D23', brand: 'Volvo', model: 'FH 540', manufacture_year: 2022, color: 'Azul', vehicle_type: 'Cavalo', fuel_type: 'Diesel S10', odometer_km: 184520, status: 'em_viagem', responsible_driver_id: 'd-1' },
    { id: 'v-2', plate: 'DEF2E45', brand: 'Scania', model: 'R450', manufacture_year: 2021, color: 'Branca', vehicle_type: 'Cavalo', fuel_type: 'Diesel S10', odometer_km: 231000, status: 'disponivel', responsible_driver_id: 'd-2' },
    { id: 'v-3', plate: 'GHI3F67', brand: 'Mercedes', model: 'Actros 2651', manufacture_year: 2023, color: 'Grafite', vehicle_type: 'Cavalo', fuel_type: 'Diesel S10', odometer_km: 96500, status: 'em_manutencao', responsible_driver_id: null },
    { id: 'c-1', plate: 'XYZ1A23', brand: 'Librelato', model: 'SR CA Graneleira', manufacture_year: 2021, color: 'Branca', vehicle_type: 'Carreta', fuel_type: '', odometer_km: 120000, status: 'disponivel', responsible_driver_id: null },
    { id: 'c-2', plate: 'QWE2B34', brand: 'Randon', model: 'SR Baú Sider', manufacture_year: 2022, color: 'Azul', vehicle_type: 'Carreta', fuel_type: '', odometer_km: 80000, status: 'disponivel', responsible_driver_id: null },
  ],
  drivers: [
    { id: 'd-1', full_name: 'Carlos Silva', phone: '(11) 99999-0001', cnh_category: 'E', cnh_expires_at: '2026-03-10', status: 'ativo' },
    { id: 'd-2', full_name: 'Ana Souza', phone: '(11) 99999-0002', cnh_category: 'D', cnh_expires_at: '2027-01-20', status: 'ativo' },
    { id: 'd-3', full_name: 'João Pereira', phone: '(11) 99999-0003', cnh_category: 'E', cnh_expires_at: '2025-12-25', status: 'afastado' },
  ],
  trips: [
    // Datas fixas no seed (nunca new Date()): evita divergência entre SSR e cliente (erro de hidratação).
    { id: 't-1', destination: 'São Paulo → Santos', purpose: 'Entrega', vehicle_id: 'v-1', trailer_id: 'c-1', driver_id: 'd-1', starts_at: '2026-12-11T08:00:00.000Z', status: 'em_andamento', budget_limit: 1500 },
    { id: 't-2', destination: 'São Paulo → Campinas', purpose: 'Coleta', vehicle_id: 'v-2', trailer_id: null, driver_id: 'd-2', starts_at: '2026-12-12T08:00:00.000Z', status: 'aguardando_aprovacao', budget_limit: 800 },
  ],
  fuelings: [
    { id: 'f-1', vehicle_id: 'v-1', fuel_type: 'Diesel S10', liters: 320, total_value: 1984, price_per_liter: 6.2, odometer_km: 184000, fueled_at: '2026-12-09T10:00:00.000Z', station: 'Posto BR-116' },
    { id: 'f-2', vehicle_id: 'v-1', fuel_type: 'Diesel S10', liters: 310, total_value: 1953, price_per_liter: 6.3, odometer_km: 184520, fueled_at: '2026-12-11T10:00:00.000Z', station: 'Posto Ipiranga' },
    { id: 'f-3', vehicle_id: 'v-1', fuel_type: 'Arla 32', liters: 20, total_value: 110, price_per_liter: 5.5, odometer_km: 184520, fueled_at: '2026-12-11T10:30:00.000Z', station: 'Posto Ipiranga' },
  ],
  maintenances: [
    { id: 'm-1', vehicle_id: 'v-3', service_type: 'Troca de óleo + filtros', kind: 'preventiva', total_value: 1850, serviced_at: '2026-12-10', status: 'em_andamento' },
  ],
  tires: [
    { id: 'p-1', code: 'PN-001', brand: 'Michelin', position: 'Dianteiro ESQ', wear_pct: 35, status: 'em_uso', vehicle_id: 'v-1' },
    { id: 'p-2', code: 'PN-002', brand: 'Pirelli', position: 'Dianteiro DIR', wear_pct: 82, status: 'em_uso', vehicle_id: 'v-2' },
  ],
  fines: [{ id: 'mu-1', vehicle_id: 'v-2', driver_id: 'd-2', infraction_code: '745-50', amount: 130.16, status: 'pendente', due_at: '2026-01-15' }],
  docs: [{ id: 'doc-1', title: 'CRLV ABC1D23', kind: 'CRLV', expires_at: '2026-03-31' }],
  depots: [
    { id: 'dep-1', name: 'CD São Paulo', address: 'Rod. Anhanguera, km 25', lat: -23.45, lng: -46.72, radius_m: 500 },
    { id: 'dep-2', name: 'CD Santos', address: 'Av. Portuária, 1000', lat: -23.96, lng: -46.33, radius_m: 500 },
  ],
  expenses: [{ id: 'e-1', trip_id: 't-1', category: 'pedagio', amount: 186.4, spent_at: '2026-12-11', status: 'pendente', description: 'Pedágios Anchieta' }],
  washes: [{ id: 'w-1', vehicle_id: 'v-2', washed_at: '2026-12-11', provider: 'Lava Rápido Central', amount: 180 }],
};

function ensureShape(vehicles: Vehicle[]): Vehicle[] {
  return vehicles.map((v) => ({
    ...v,
    vehicle_type: v.vehicle_type ?? 'Cavalo',
    responsible_driver_id: v.responsible_driver_id ?? FIXED_SEED[v.id] ?? null,
  }));
}

/** Completa seeds novos em bases locais antigas (aditivo: nunca apaga edição do usuário). */
function completeSeed(parsed: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...parsed };
  const haveVeh = new Set<string>(((out.vehicles ?? []) as Vehicle[]).map((v) => v.id));
  const missingVeh = (SEED.vehicles as Vehicle[]).filter((v) => !haveVeh.has(v.id));
  out.vehicles = ensureShape([...((out.vehicles ?? []) as Vehicle[]), ...missingVeh]);
  out.fuelings = ((out.fuelings ?? []) as Fueling[]).map((f) => ({ ...f, fuel_type: f.fuel_type ?? 'Diesel S10' }));
  if (!(out.fuelings as Fueling[]).some((f) => f.fuel_type === 'Arla 32') && (out.vehicles as Vehicle[]).some((v) => v.id === 'v-1')) {
    out.fuelings = [...(out.fuelings as Fueling[]), ...(SEED.fuelings as Fueling[]).filter((f) => f.id === 'f-3')];
  }
  out.trips = ((out.trips ?? []) as Trip[]).map((t) => ({ ...t, trailer_id: t.trailer_id ?? null }));
  // Higiene: desgaste sempre entre 0 e 100 (corrige registros antigos inválidos).
  out.tires = ((out.tires ?? []) as Tire[]).map((t) => ({ ...t, wear_pct: Math.min(100, Math.max(0, Number(t.wear_pct) || 0)) }));
  if (!(out.depots as Depot[] | undefined)?.length) out.depots = SEED.depots as Depot[];
  return out;
}

export const useFleet = create<FleetState>((set, get) => ({
  ...SEED, hydrated: false,
  hydrate: () => {
    if (get().hydrated) return;
    try {
      const raw = localStorage.getItem(storeKey());
      if (raw) {
        const parsed = completeSeed(JSON.parse(raw));
        set({ ...parsed, hydrated: true });
        return;
      }
    } catch { /* vazio */ }
    // Empresa nova começa vazia; só a base original recebe o seed demo.
    if (storeKey() === LS_BASE) {
      set({ hydrated: true });
      try { localStorage.setItem(storeKey(), JSON.stringify(SEED)); } catch { /* ignore */ }
    } else {
      const empty = { vehicles: [], drivers: [], trips: [], fuelings: [], maintenances: [], tires: [], fines: [], docs: [], expenses: [], washes: [], depots: [] };
      set({ ...empty, hydrated: true });
      try { localStorage.setItem(storeKey(), JSON.stringify(empty)); } catch { /* ignore */ }
    }
  },
  add: (table, row) => {
    try { auditLog('criar', table, String((row as { id?: unknown }).id ?? ''), describeRow(table, row as Record<string, unknown>)); } catch { /* ignore */ }
    set((s) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const next = { ...s, [table]: [...((s as any)[table] as unknown[]), row] } as Partial<FleetState>;
      try { localStorage.setItem(storeKey(), JSON.stringify({ ...s, ...next, hydrated: undefined })); } catch { /* ignore */ }
      return next as FleetState;
    });
  },
  update: (table, id, patch) => {
    try { auditLog('editar', table, id, Object.keys(patch).join(',')); } catch { /* ignore */ }
    set((s) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const arr = ((s as any)[table] as { id: string }[]).map((r) => (r.id === id ? { ...r, ...patch } : r));
      const next = { ...s, [table]: arr } as Partial<FleetState>;
      try { localStorage.setItem(storeKey(), JSON.stringify({ ...s, ...next, hydrated: undefined })); } catch { /* ignore */ }
      return next as Partial<FleetState>;
    }) as unknown as void;
  },
  clearAll: () => {
    const empty = { vehicles: [], drivers: [], trips: [], fuelings: [], maintenances: [], tires: [], fines: [], docs: [], expenses: [], washes: [], depots: [] };
    set({ ...empty, hydrated: true });
    try { localStorage.setItem(storeKey(), JSON.stringify(empty)); } catch { /* ignore */ }
  },
  remove: (table, id) => {
    try { auditLog('excluir', table, id, ''); } catch { /* ignore */ }
    set((s) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const arr = ((s as any)[table] as { id: string }[]).filter((r) => r.id !== id);
      return { ...s, [table]: arr } as FleetState;
    });
  },
}));
