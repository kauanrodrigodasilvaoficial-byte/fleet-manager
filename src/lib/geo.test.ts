import { describe, expect, it } from 'vitest';
import { haversineKm, trackDistanceKm } from './geo';

describe('GPS auxiliar (Prompt §11)', () => {
  it('distância SP—Santos ~ 50-80km', () => {
    const d = haversineKm({ lat: -23.55, lng: -46.63, at: '2026-01-01' }, { lat: -23.96, lng: -46.33, at: '2026-01-01' });
    expect(d).toBeGreaterThan(40);
    expect(d).toBeLessThan(100);
  });
  it('trilha soma segmentos', () => {
    const t = [
      { lat: 0, lng: 0, at: '2026-01-01T00:00:00Z' },
      { lat: 0, lng: 0.01, at: '2026-01-01T00:10:00Z' },
    ];
    expect(trackDistanceKm(t)).toBeGreaterThan(1);
  });
});
