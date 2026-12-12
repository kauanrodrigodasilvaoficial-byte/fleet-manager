import { describe, expect, it } from 'vitest';
import { analyzeLocal } from './ai';

describe('IA local (Prompt §23)', () => {
  it('não inventa sem dados e resume com dados reais', () => {
    const empty = analyzeLocal({ vehicles: [], fuelings: [], maintenances: [], expenses: [], tires: [], fines: [] });
    expect(empty.totalCost).toBe(0);
    expect(empty.avgKmL).toBeNull();
    const full = analyzeLocal({
      vehicles: [{ id: 'v1', plate: 'ABC1D23', model: 'FH', odometer_km: 10000 }],
      fuelings: [
        { vehicle_id: 'v1', liters: 100, total_value: 600, odometer_km: 9000, fueled_at: '2026-01-01' },
        { vehicle_id: 'v1', liters: 100, total_value: 600, odometer_km: 9500, fueled_at: '2026-01-10' },
      ],
      maintenances: [],
      expenses: [],
      tires: [{ wear_pct: 85, code: 'PN-1' }],
      fines: [],
    });
    expect(full.totalCost).toBe(1200);
    expect(full.alerts.join(' ')).toMatch(/PN-1/);
  });
});
