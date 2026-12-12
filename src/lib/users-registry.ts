// Cadastro local de usuários (modo sem Supabase).
// O admin cria logins por pessoa/cargo; com Supabase o canônico é o Auth + profiles.
import type { Role } from './permissions';
import { loadCustomRoles } from './permissions-store';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Empresa do usuário (login cai direto nela). Ausente = superadmin da plataforma. */
  companyId?: string;
  /** Para cargo personalizado, qual deles. */
  customRoleId?: string;
  driverId?: string;
  /** Vazio = sem senha (entra com qualquer uma). */
  password?: string;
  active: boolean;
}

/** Conta mestre da empresa: acesso total, não pode ser apagada nem desativada. */
export const MASTER_EMAIL = 'nazilaia38@gmail.com';

const KEY = 'fleet.users.v1';

const DEMO_SEED: AppUser[] = [
  { id: 'u-master', name: 'Master', email: MASTER_EMAIL, role: 'admin', companyId: 'local', active: true },
];

export function loadUsers(): AppUser[] {
  try {
    if (typeof window === 'undefined') return [...DEMO_SEED];
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      localStorage.setItem(KEY, JSON.stringify(DEMO_SEED));
      return [...DEMO_SEED];
    }
    const arr = JSON.parse(raw) as AppUser[];
    const list = Array.isArray(arr) ? arr : [...DEMO_SEED];
    // Garante o acesso master em bases antigas (sem ele ninguém administraria o app).
    if (!list.some((u) => u.email.toLowerCase() === MASTER_EMAIL)) {
      list.push({ id: 'u-master', name: 'Master', email: MASTER_EMAIL, role: 'admin', companyId: 'local', active: true });
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
    }
    return list;
  } catch {
    return [...DEMO_SEED];
  }
}

export function saveUsers(users: AppUser[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(users));
  } catch {
    /* ignore */
  }
}

export function findUserByEmail(email: string): AppUser | undefined {
  const e = email.trim().toLowerCase();
  return loadUsers().find((u) => u.email.toLowerCase() === e);
}

export function upsertUser(user: AppUser): void {
  const users = loadUsers();
  const i = users.findIndex((u) => u.id === user.id);
  if (i >= 0) users[i] = user;
  else users.push(user);
  saveUsers(users);
}

export function removeUser(id: string): void {
  saveUsers(loadUsers().filter((u) => u.id !== id));
}

export function loadCustomRoleLabel(customRoleId?: string): string | undefined {
  if (!customRoleId) return undefined;
  return loadCustomRoles().find((c) => c.id === customRoleId)?.label;
}
