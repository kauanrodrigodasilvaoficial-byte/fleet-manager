'use client';
import Link from 'next/link';
import { AuthProvider, useSession } from '@/lib/auth';
import { Sidebar } from '@/components/Sidebar';
import { SyncBadge } from '@/components/SyncBadge';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NotificationsBell } from '@/components/NotificationsBell';
import { can, type ModuleKey } from '@/lib/permissions';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Rota -> módulo exigido. Motorista sem visão gerencial é barrado aqui também
// (não apenas no menu): "nem mesmo observar".
// App de empresa única: sem portal de empresas (removido).
const MOD_FOR_PATH: Record<string, ModuleKey> = {
  '/dashboard': 'dashboard',
  '/facility': 'dashboard',
  '/vehicles': 'vehicles',
  '/drivers': 'drivers',
  '/trips': 'trips',
  '/tracking': 'tracking',
  '/checklists': 'checklists',
  '/fuel': 'fuel',
  '/maintenance': 'maintenance',
  '/tires': 'tires',
  '/fines': 'fines',
  '/documents': 'documents',
  '/expenses': 'expenses',
  '/finance': 'finance',
  '/wash': 'wash',
  '/calendar': 'calendar',
  '/reports': 'reports',
  '/users': 'users',
  '/assistant': 'dashboard',
  '/settings': 'settings',
  '/implantacao': 'settings',
};

function Guard({ children }: { children: React.ReactNode }) {
  const { session, stopPreview } = useSession();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (session === null) {
      try {
        if (!localStorage.getItem('fleet.session.v1')) router.replace('/login');
      } catch { router.replace('/login'); }
    }
  }, [session, router]);
  if (session) {
    const mod = MOD_FOR_PATH[path];
    if (mod && !can(session.permissions, mod, 'view')) {
      return (
        <div className="mx-auto mt-16 max-w-md card text-center">
          <div className="text-4xl">🔒</div>
          <div className="mt-2 text-lg font-bold">Sem acesso a esta área</div>
          <p className="mt-1 text-sm text-slate-400">Seu cargo ({session.roleLabel ?? session.role}) não tem permissão de visualização aqui. Fale com o gerente.</p>
          <Link href="/driver" className="btn-primary mt-4 w-full">Ir para Meu Painel</Link>
          {session.role === 'custom' && (
            <button className="btn-ghost mt-2 w-full" onClick={stopPreview}>Sair da visualização</button>
          )}
        </div>
      );
    }
  }
  return (
    <>
      {session?.role === 'custom' && (
        <div className="sticky top-0 z-40 flex items-center gap-2 border-b border-brand-500/40 bg-brand-600/15 px-3 py-1.5 text-xs">
          <span className="flex-1">👁 Visualizando como <b>{session.roleLabel}</b> — o menu e as telas seguem esse perfil.</span>
          <button className="underline" onClick={stopPreview}>Voltar ao meu perfil</button>
        </div>
      )}
      {children}
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Guard>
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-white/10 bg-graphite-950/90 p-2 backdrop-blur lg:p-3">
              <div className="ml-12 min-w-0 flex-1 lg:ml-0 lg:flex-none">
                <SyncBadge />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <NotificationsBell />
                <ThemeToggle />
              </div>
            </header>
            <main className="mx-auto w-full max-w-7xl flex-1 p-3 sm:p-4 lg:p-6">{children}</main>
          </div>
        </div>
      </Guard>
    </AuthProvider>
  );
}
