import { describe, expect, it } from 'vitest';
import { MASTER_EMAIL, findUserByEmail } from './users-registry';

describe('cadastro de usuários (modo local)', () => {
  it('traz a conta master com acesso total', () => {
    expect(findUserByEmail(MASTER_EMAIL)?.role).toBe('admin');
    expect(findUserByEmail('NAZILAIA38@GMAIL.COM')?.email).toBe(MASTER_EMAIL);
  });
  it('ignora e-mail desconhecido', () => {
    expect(findUserByEmail('ninguem@fleet.local')).toBeUndefined();
  });
});
