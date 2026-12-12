// Trava de exclusão: antes de apagar qualquer registro, o sistema exige a senha.
// - Com Supabase configurado: reautentica com a senha da conta (signInWithPassword).
// - Modo local (demo): compara com a senha de exclusão (Configurações › Segurança).

const KEY = 'fleet.deletepw.v1';
export const DEFAULT_DELETE_PASSWORD = 'fleet123';

export function getDeletePassword(): string {
  try {
    if (typeof window === 'undefined') return DEFAULT_DELETE_PASSWORD;
    return localStorage.getItem(KEY) ?? DEFAULT_DELETE_PASSWORD;
  } catch {
    return DEFAULT_DELETE_PASSWORD;
  }
}

export function setDeletePassword(pw: string): void {
  try {
    localStorage.setItem(KEY, pw);
  } catch {
    /* ignore */
  }
}

export function verifyLocalDeletePassword(input: string): boolean {
  return input.length > 0 && input === getDeletePassword();
}
