import { describe, expect, it } from 'vitest';
import { parseCommand, type FleetRef } from './facility';

const FLEET: FleetRef = {
  vehicles: [
    { id: 'v-1', plate: 'ABC1D23', brand: 'Volvo', model: 'FH 540', vehicle_type: 'Cavalo' },
    { id: 'c-1', plate: 'XYZ1A23', brand: 'Librelato', model: 'SR CA Graneleira', vehicle_type: 'Carreta' },
  ],
  drivers: [{ id: 'd-1', full_name: 'Carlos Silva' }],
};

describe('Facilidades — entendimento (pt-BR)', () => {
  it('lavar cavalo pela placa', () => {
    const r = parseCommand('quero lavar o cavalo ABC1D23', FLEET);
    expect(r.module).toBe('wash');
    expect(r.filled.vehicle_id).toBe('v-1');
    expect(r.missing).toEqual([]);
  });
  it('abastecimento com litros + arla + posto', () => {
    const r = parseCommand('abastecer 20 litros de arla no posto ipiranga abc1d23', FLEET);
    expect(r.module).toBe('fuel');
    expect(r.filled.liters).toBe('20');
    expect(r.filled.fuel_type).toBe('Arla 32');
    expect(r.filled.vehicle_id).toBe('v-1');
  });
  it('pneu da carreta com desgaste', () => {
    const r = parseCommand('trocar pneu da carreta XYZ1A23 com 80% de desgaste', FLEET);
    expect(r.module).toBe('tires');
    expect(r.filled.vehicle_id).toBe('c-1');
    expect(r.filled.wear_pct).toBe('80');
  });
  it('viagem com destino e data', () => {
    const r = parseCommand('viagem para santos amanha', FLEET);
    expect(r.module).toBe('trips');
    expect(r.filled.destination).toMatch(/santos/);
    expect(r.filled.starts_at).toMatch(/T08:00$/);
  });
  it('multa com valor', () => {
    const r = parseCommand('registrar multa de R$ 130,16', FLEET);
    expect(r.module).toBe('fines');
    expect(r.filled.amount).toBe('130.16');
  });
  it('texto vago cai no assistente', () => {
    const r = parseCommand('blablabla xyz nada a ver', FLEET);
    expect(r.module).toBe('assistant');
  });
});
