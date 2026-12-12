export type Role = 'admin' | 'gerente' | 'financeiro' | 'manutencao' | 'motorista' | 'custom' | 'superadmin';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'reject' | 'export' | 'admin';
export type ModuleKey =
  | 'dashboard' | 'vehicles' | 'drivers' | 'trips' | 'tracking'
  | 'checklists' | 'fuel' | 'maintenance' | 'tires' | 'fines'
  | 'documents' | 'expenses' | 'finance' | 'wash' | 'calendar'
  | 'reports' | 'settings' | 'users';

export type Permissions = Partial<Record<ModuleKey, PermissionAction[]>>;

// Motorista: operação do próprio cavalo apenas. Sem visão gerencial
// (relatórios, financeiro, configurações, usuários) — nem mesmo observar.
export const DEFAULT_PERMISSIONS: Record<Exclude<Role, 'custom'>, Permissions> = {
  admin: {
    dashboard: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'admin'],
    vehicles: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'admin'],
    drivers: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'admin'],
    trips: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'admin'],
    tracking: ['view', 'export', 'admin'],
    checklists: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'admin'],
    fuel: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'admin'],
    maintenance: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'admin'],
    tires: ['view', 'create', 'edit', 'delete', 'export', 'admin'],
    fines: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'admin'],
    documents: ['view', 'create', 'edit', 'delete', 'export', 'admin'],
    expenses: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'admin'],
    finance: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'admin'],
    wash: ['view', 'create', 'edit', 'delete', 'export', 'admin'],
    calendar: ['view', 'create', 'edit', 'delete'],
    reports: ['view', 'export', 'admin'],
    settings: ['view', 'edit', 'admin'],
    users: ['view', 'create', 'edit', 'delete', 'admin'],
  },
  gerente: {
    dashboard: ['view', 'export'],
    vehicles: ['view', 'create', 'edit', 'export'],
    drivers: ['view', 'create', 'edit', 'export'],
    trips: ['view', 'create', 'edit', 'approve', 'reject', 'export'],
    tracking: ['view'],
    checklists: ['view', 'approve', 'export'],
    fuel: ['view', 'export'],
    maintenance: ['view', 'create', 'edit', 'approve', 'export'],
    tires: ['view', 'export'],
    fines: ['view', 'export'],
    documents: ['view', 'export'],
    expenses: ['view', 'approve', 'reject', 'export'],
    finance: ['view', 'export'],
    wash: ['view', 'create', 'edit'],
    calendar: ['view', 'create', 'edit'],
    reports: ['view', 'export'],
    settings: ['view'],
    users: ['view'],
  },
  financeiro: {
    dashboard: ['view', 'export'],
    vehicles: ['view'],
    drivers: ['view'],
    trips: ['view'],
    tracking: ['view'],
    checklists: ['view'],
    fuel: ['view', 'approve', 'export'],
    maintenance: ['view', 'export'],
    tires: ['view'],
    fines: ['view', 'create', 'edit', 'export'],
    documents: ['view'],
    expenses: ['view', 'create', 'edit', 'approve', 'reject', 'export'],
    finance: ['view', 'create', 'edit', 'export'],
    wash: ['view', 'export'],
    calendar: ['view'],
    reports: ['view', 'export'],
    settings: ['view'],
    users: ['view'],
  },
  manutencao: {
    dashboard: ['view'],
    vehicles: ['view', 'edit'],
    drivers: ['view'],
    trips: ['view'],
    tracking: ['view'],
    checklists: ['view', 'approve'],
    fuel: ['view'],
    maintenance: ['view', 'create', 'edit', 'delete', 'export'],
    tires: ['view', 'create', 'edit', 'delete', 'export'],
    fines: ['view'],
    documents: ['view'],
    expenses: ['view'],
    finance: ['view'],
    wash: ['view'],
    calendar: ['view', 'create', 'edit'],
    reports: ['view'],
    settings: ['view'],
    users: ['view'],
  },
  motorista: {
    dashboard: ['view'],
    vehicles: ['view'],
    drivers: ['view'],
    trips: ['view', 'create'],
    tracking: ['view'],
    checklists: ['view', 'create', 'edit'],
    fuel: ['view', 'create'],
    maintenance: ['view', 'create'],
    tires: ['view'],
    fines: ['view'],
    documents: ['view'],
    expenses: ['view', 'create'],
    finance: [],
    wash: ['view', 'create'],
    calendar: ['view'],
    reports: [],
    settings: [],
    users: [],
  },
  superadmin: {},
};

export function can(perms: Permissions | undefined, mod: ModuleKey, action: PermissionAction): boolean {
  if (!perms) return false;
  return (perms[mod] ?? []).includes(action);
}

export function mergePermissions(base: Permissions, overrides: Permissions): Permissions {
  const out: Permissions = { ...base };
  for (const k of Object.keys(overrides) as ModuleKey[]) out[k] = overrides[k]!;
  return out;
}

/** Superadmin (dono da plataforma): acesso total, em qualquer empresa. */
DEFAULT_PERMISSIONS.superadmin = { ...DEFAULT_PERMISSIONS.admin };
