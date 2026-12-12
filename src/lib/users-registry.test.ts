import { describe, expect, it } from 'vitest';
import { findUserByEmail } from './users-registry';

describe('cadastro de usuários (modo local)', () => {
  it('encontra os acessos demo iniciais', () => {
    expect(findUserByEmail('admin@fleet.local')?.role).toBe('superadmin');
    expect(findUserByEmail('MOTORISTA@FLEET.LOCAL')?.driverId).toBe('d-1');
  });
  it('ignora e-mail desconhecido', () => {
    expect(findUserByEmail('ninguem@fleet.local')).toBeUndefined();
  });
});
