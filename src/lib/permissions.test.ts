import { describe, expect, it } from 'vitest';
import { DEFAULT_PERMISSIONS, can } from './permissions';

describe('permissões (Prompt §5)', () => {
  it('motorista não aprova viagens, gerente sim', () => {
    expect(can(DEFAULT_PERMISSIONS.motorista, 'trips', 'approve')).toBe(false);
    expect(can(DEFAULT_PERMISSIONS.gerente, 'trips', 'approve')).toBe(true);
  });
  it('admin tem tudo', () => {
    expect(can(DEFAULT_PERMISSIONS.admin, 'finance', 'admin')).toBe(true);
  });
});
