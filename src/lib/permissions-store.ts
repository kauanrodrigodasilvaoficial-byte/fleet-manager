import { DEFAULT_PERMISSIONS, type Permissions, type Role } from './permissions';

const KEY = 'fleet.perms.v1';

export type RoleMatrix = Record<string, Permissions>;

export interface CustomRoleDef {
  id: string;
  label: string;
}

const ROLES_KEY = 'fleet.roles.custom.v1';

/** Perfis personalizados criados pelo admin (base para criar perfis por empresa). */
export function loadCustomRoles(): CustomRoleDef[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(ROLES_KEY);
    return raw ? (JSON.parse(raw) as CustomRoleDef[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomRoles(roles: CustomRoleDef[]): void {
  try {
    localStorage.setItem(ROLES_KEY, JSON.stringify(roles));
  } catch {
    /* ignore */
  }
}

/** Overrides definidos pelo admin (Users). Fora do browser retorna {}. */
export function loadOverrides(): RoleMatrix {
  try {
    if (typeof window === 'undefined') return {};
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as RoleMatrix) : {};
  } catch {
    return {};
  }
}

export function saveOverrides(m: RoleMatrix): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}

export function resetOverrides(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Permissões efetivas do cargo = padrão + personalizações do admin. */
export function getRolePermissions(role: Role): Permissions {
  const base: Permissions = role === 'custom' ? {} : { ...DEFAULT_PERMISSIONS[role] };
  const over = loadOverrides()[role];
  if (!over) return base;
  return { ...base, ...over };
}
