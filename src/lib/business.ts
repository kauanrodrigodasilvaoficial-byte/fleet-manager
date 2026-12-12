import { z } from 'zod';

export const vehicleSchema = z.object({
  plate: z.string().min(7).max(8).transform((s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')),
  brand: z.string().min(1),
  model: z.string().min(1),
  manufacture_year: z.coerce.number().int().min(1980).max(2035).optional(),
  color: z.string().optional(),
  renavam: z.string().optional(),
  chassis: z.string().optional(),
  category: z.string().optional(),
  vehicle_type: z.string().optional(),
  load_capacity_kg: z.coerce.number().nonnegative().optional(),
  fuel_type: z.string().optional(),
  odometer_km: z.coerce.number().nonnegative().default(0),
  status: z.enum(['ativo', 'disponivel', 'em_viagem', 'em_manutencao', 'inativo', 'vendido']).default('disponivel'),
});

export const driverSchema = z.object({
  full_name: z.string().min(3),
  cpf: z.string().optional(),
  phone: z.string().optional(),
  cnh_number: z.string().optional(),
  cnh_category: z.string().optional(),
  cnh_expires_at: z.string().optional(),
  status: z.enum(['ativo', 'afastado', 'desligado']).default('ativo'),
});

export const tripSchema = z.object({
  vehicle_id: z.string().uuid().nullable().optional(),
  trailer_id: z.string().uuid().nullable().optional(),
  driver_id: z.string().uuid().nullable().optional(),
  destination: z.string().min(2),
  purpose: z.string().optional(),
  starts_at: z.string().min(1),
  ends_at: z.string().optional(),
  budget_limit: z.coerce.number().nonnegative().default(0),
});

export const fuelingSchema = z.object({
  vehicle_id: z.string().min(1),
  liters: z.coerce.number().positive(),
  price_per_liter: z.coerce.number().positive(),
  odometer_km: z.coerce.number().nonnegative(),
  station: z.string().optional(),
  fuel_type: z.string().optional(),
  fueling_type: z.enum(['completo', 'parcial']).default('completo'),
});

export type TripStatus =
  | 'solicitada' | 'aguardando_aprovacao' | 'aprovada'
  | 'rejeitada' | 'em_andamento' | 'concluida' | 'cancelada';

/** Regra de negócio: detectar conflito de agendamento (overlap) — §10 do Prompt Mestre. */
export function tripsOverlap(
  a: { starts_at: string | Date; ends_at?: string | Date | null },
  b: { starts_at: string | Date; ends_at?: string | Date | null },
): boolean {
  const s1 = new Date(a.starts_at).getTime();
  const e1 = a.ends_at ? new Date(a.ends_at).getTime() : s1 + 4 * 3600_000;
  const s2 = new Date(b.starts_at).getTime();
  const e2 = b.ends_at ? new Date(b.ends_at).getTime() : s2 + 4 * 3600_000;
  return s1 < e2 && s2 < e1;
}

export interface SchedEntry {
  vehicle_id?: string | null;
  trailer_id?: string | null;
  driver_id?: string | null;
  starts_at: string;
  ends_at?: string | null;
  status: string;
}

/** O cavalo é fixo (só muda com caminhão novo); a carreta varia por viagem e
 *  também não pode ser alocada em duas operações ao mesmo tempo. */
export function hasSchedulingConflict(
  candidate: { vehicle_id?: string | null; trailer_id?: string | null; driver_id?: string | null; starts_at: string; ends_at?: string | null },
  existing: SchedEntry[],
): string | null {
  const active = new Set(['aprovada', 'em_andamento', 'solicitada', 'aguardando_aprovacao']);
  for (const t of existing) {
    if (!active.has(t.status)) continue;
    const sameVehicle = candidate.vehicle_id && t.vehicle_id && candidate.vehicle_id === t.vehicle_id;
    const sameDriver = candidate.driver_id && t.driver_id && candidate.driver_id === t.driver_id;
    const sameTrailer = candidate.trailer_id && t.trailer_id && candidate.trailer_id === t.trailer_id;
    if (!sameVehicle && !sameDriver && !sameTrailer) continue;
    if (tripsOverlap(candidate, t)) {
      if (sameVehicle) return 'Veículo já reservado neste período.';
      if (sameTrailer) return 'Carreta já reservada neste período.';
      return 'Motorista já alocado neste período.';
    }
  }
  return null;
}

/** Consumo km/L entre dois abastecimentos completos consecutivos. */
export function kmPerLiter(prev: { odometer_km: number }, curr: { odometer_km: number; liters: number }): number | null {
  const dist = curr.odometer_km - prev.odometer_km;
  if (dist <= 0 || curr.liters <= 0) return null;
  return dist / curr.liters;
}

/** Sinaliza abastecimento suspeito sem acusar (apenas flag para análise humana). */
export function flagFueling(
  curr: { odometer_km: number; liters: number; fueled_at: string },
  prev?: { odometer_km: number; fueled_at: string } | null,
  avgKmL?: number | null,
): string | null {
  if (prev && curr.odometer_km < prev.odometer_km) return 'Hodômetro menor que o registro anterior.';
  if (prev) {
    const kmL = kmPerLiter({ odometer_km: prev.odometer_km }, { odometer_km: curr.odometer_km, liters: curr.liters });
    if (kmL != null && avgKmL && avgKmL > 0) {
      if (kmL < avgKmL * 0.6) return `Consumo ${kmL.toFixed(1)} km/L muito abaixo da média ${avgKmL.toFixed(1)} km/L.`;
      if (kmL > avgKmL * 1.6) return `Consumo ${kmL.toFixed(1)} km/L muito acima da média ${avgKmL.toFixed(1)} km/L.`;
    }
  }
  return null;
}

/** Custo por km de um veículo no período. */
export function costPerKm(totalCost: number, kmDriven: number): number | null {
  if (kmDriven <= 0) return null;
  return totalCost / kmDriven;
}
