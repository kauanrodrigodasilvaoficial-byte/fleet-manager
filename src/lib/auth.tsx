'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import type { Permissions, Role } from '@/lib/permissions';
import { getRolePermissions, loadOverrides } from '@/lib/permissions-store';
import { getCompany, loadCompanies } from '@/lib/company';
import { findUserByEmail, loadCustomRoleLabel } from '@/lib/users-registry';

export interface Session {
  name: string;
  email: string;
  role: Role;
  /** Rótulo exibido quando visualizando um perfil personalizado. */
  roleLabel?: string;
  company: string;
  companyId?: string;
  permissions: Permissions;
  /** Motorista vinculado ao cadastro de motoristas (visão simplificada). */
  driverId?: string;
}

const KEY = 'fleet.session.v1';

export function lookupRole(email: string): Role | null {
  const u = findUserByEmail(email);
  return u && u.active ? u.role : null;
}

// Compat: redirecionamento pós-login usa o cargo.
export function demoRole(email: string): Role | null {
  return lookupRole(email);
}

const Ctx = createContext<{
  session: Session | null;
  login: (email: string, password?: string) => boolean;
  logout: () => void;
  refreshPermissions: () => void;
  refreshCompany: () => void;
  previewAs: (label: string, perms: Permissions) => void;
  stopPreview: () => void;
  enterCompany: (id: string) => void;
  exitCompany: () => void;
}>({
  session: null,
  login: () => false,
  logout: () => {},
  refreshPermissions: () => {},
  refreshCompany: () => {},
  previewAs: () => {},
  stopPreview: () => {},
  enterCompany: () => {},
  exitCompany: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Session;
        // Reaplica a matriz vigente (admin pode ter alterado permissões).
        setSession({ ...s, company: getCompany().name, permissions: getRolePermissions(s.role) });
      }
    } catch {
      /* ignore */
    }
  }, []);
  const login = (email: string, password = '') => {
    const u = findUserByEmail(email);
    if (!u || !u.active) return false;
    if (u.password && password !== u.password) return false;
    const perms = u.role === 'custom' && u.customRoleId
      ? { ...(loadOverrides()[u.customRoleId] ?? {}) }
      : getRolePermissions(u.role);
    const companyId = u.companyId;
    const companyName = companyId ? (loadCompanies().find((c) => c.id === companyId)?.name ?? getCompany().name) : getCompany().name;
    const full: Session = {
      name: u.name,
      email: u.email,
      role: u.role,
      roleLabel: u.role === 'custom' ? loadCustomRoleLabel(u.customRoleId) ?? 'Personalizado' : undefined,
      driverId: u.driverId,
      companyId,
      company: companyName,
      permissions: perms,
    };
    setSession(full);
    try {
      localStorage.setItem(KEY, JSON.stringify(full));
    } catch {
      /* ignore */
    }
    return true;
  };
  const logout = () => {
    setSession(null);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  };
  const refreshPermissions = () => {
    setSession((s) => {
      if (!s) return s;
      const next = { ...s, permissions: getRolePermissions(s.role) };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const refreshCompany = () => {
    setSession((s) => {
      if (!s) return s;
      const next = { ...s, company: getCompany().name };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const stopPreview = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Session;
        setSession({ ...s, roleLabel: undefined, permissions: getRolePermissions(s.role) });
        return;
      }
    } catch { /* ignore */ }
    logout();
  };
  const enterCompany = (id: string) => {
    const c = loadCompanies().find((x) => x.id === id);
    if (!c) return;
    setSession((sess) => {
      if (!sess) return sess;
      const next = { ...sess, companyId: c.id, company: c.name };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const exitCompany = () => {
    setSession((sess) => {
      if (!sess) return sess;
      const next = { ...sess, companyId: undefined as string | undefined, company: getCompany().name };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const previewAs = (label: string, perms: Permissions) => {
    setSession((s) => (s ? { ...s, role: 'custom' as Role, roleLabel: label, permissions: perms } : s));
  };
  return <Ctx.Provider value={{ session, login, logout, refreshPermissions, refreshCompany, previewAs, stopPreview, enterCompany, exitCompany }}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);
