import { describe, expect, it } from 'vitest';
import { hasSchedulingConflict, kmPerLiter, flagFueling, costPerKm, tripsOverlap } from '../lib/business';

describe('regras de viagem (Prompt §10)', () => {
  it('detecta overlap de horários', () => {
    // sem ends_at, assume janela operacional padrão de 4h
    expect(tripsOverlap({ starts_at: '2026-01-01T10:00:00Z' }, { starts_at: '2026-01-01T16:00:00Z' })).toBe(false);
    expect(tripsOverlap({ starts_at: '2026-01-01T10:00:00Z', ends_at: '2026-01-01T14:00:00Z' }, { starts_at: '2026-01-01T12:00:00Z' })).toBe(true);
  });
  it('bloqueia veículo duplicado no mesmo período', () => {
    const err = hasSchedulingConflict(
      { vehicle_id: 'v1', starts_at: '2026-01-01T10:00:00Z' },
      [{ vehicle_id: 'v1', starts_at: '2026-01-01T12:00:00Z', status: 'aprovada' }],
    );
    expect(err).toMatch(/Veículo/);
  });
  it('bloqueia carreta duplicada no mesmo período', () => {
    const err = hasSchedulingConflict(
      { vehicle_id: 'v9', trailer_id: 'c1', starts_at: '2026-01-01T10:00:00Z' },
      [{ vehicle_id: 'v2', trailer_id: 'c1', starts_at: '2026-01-01T12:00:00Z', status: 'aprovada' }],
    );
    expect(err).toMatch(/Carreta/);
  });
  it('permite após conclusão', () => {
    const err = hasSchedulingConflict(
      { vehicle_id: 'v1', starts_at: '2026-01-01T10:00:00Z' },
      [{ vehicle_id: 'v1', starts_at: '2026-01-01T12:00:00Z', status: 'concluida' }],
    );
    expect(err).toBeNull();
  });
});

describe('combustível (Prompt §13)', () => {
  it('calcula km/L', () => {
    expect(kmPerLiter({ odometer_km: 1000 }, { odometer_km: 1500, liters: 100 })).toBe(5);
    expect(kmPerLiter({ odometer_km: 1500 }, { odometer_km: 1400, liters: 50 })).toBeNull();
  });
  it('sinaliza hodômetro inconsistente sem acusar', () => {
    const flag = flagFueling({ odometer_km: 900, liters: 50, fueled_at: '2026-01-02' }, { odometer_km: 1000, fueled_at: '2026-01-01' });
    expect(flag).toMatch(/Hodômetro/);
  });
  it('custo por km', () => {
    expect(costPerKm(1000, 500)).toBe(2);
    expect(costPerKm(1000, 0)).toBeNull();
  });
});
