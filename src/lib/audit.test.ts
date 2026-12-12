import { describe, expect, it } from 'vitest';
import { auditLog, listAudit } from './audit';

describe('auditoria local', () => {
  it('registra ação com ator e horário', () => {
    auditLog('criar', 'vehicles', 'v-1', 'vehicles:ABC1D23');
    const items = listAudit(10);
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].action).toBe('criar');
    expect(items[0].entity).toBe('vehicles');
    expect(typeof items[0].at).toBe('string');
  });
});
