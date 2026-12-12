import { describe, expect, it } from 'vitest';
import { DEFAULT_DELETE_PASSWORD, verifyLocalDeletePassword } from './delete-guard';

describe('trava de exclusão', () => {
  it('aceita a senha padrão no modo local', () => {
    expect(verifyLocalDeletePassword(DEFAULT_DELETE_PASSWORD)).toBe(true);
  });
  it('rejeita senha errada e vazia', () => {
    expect(verifyLocalDeletePassword('senha-errada')).toBe(false);
    expect(verifyLocalDeletePassword('')).toBe(false);
  });
});
