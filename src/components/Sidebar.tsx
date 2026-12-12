'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from '@/lib/auth';
import { can, type ModuleKey, type Role } from '@/lib/permissions';

const ITEMS: { href: string; label: string; icon: string; mod: ModuleKey; roles?: Role[] }[] = [
  { href: '/dashboard', label: 'Dashboard', icon: '📊', mod: 'dashboard' as const },
  { href: '/driver', label: 'Meu Painel', icon: '🧭', mod: 'dashboard' as const },
  { href: '/facility', label: 'Facilidades', icon: '✨', mod: 'dashboard' as const },
  { href: '/vehicles', label: 'Veículos', icon: '🚛', mod: 'vehicles' as const },
  { href: '/drivers', label: 'Motoristas', icon: '🧑‍✈️', mod: 'drivers' as const },
  { href: '/trips', label: 'Viagens', icon: '🗺️', mod: 'trips' as const },
  { href: '/tracking', label: 'Rastreamento', icon: '📍', mod: 'tracking' as const },
  { href: '/checklists', label: 'Checklists', icon: '✅', mod: 'checklists' as const },
  { href: '/fuel', label: 'Combustível', icon: '⛽', mod: 'fuel' as const },
  { href: '/maintenance', label: 'Manutenção', icon: '🔧', mod: 'maintenance' as const },
  { href: '/tires', label: 'Pneus', icon: '🛞', mod: 'tires' as const },
  { href: '/fines', label: 'Multas', icon: '🧾', mod: 'fines' as const },
  { href: '/documents', label: 'Documentos', icon: '📄', mod: 'documents' as const },
  { href: '/expenses', label: 'Despesas', icon: '💸', mod: 'expenses' as const },
  { href: '/finance', label: 'Financeiro', icon: '💰', mod: 'finance' as const },
  { href: '/wash', label: 'Lavagem', icon: '🧼', mod: 'wash' as const },
  { href: '/occurrences', label: 'Ocorrências', icon: '⚠️', mod: 'checklists' as const },
  { href: '/calendar', label: 'Calendário', icon: '📅', mod: 'calendar' as const },
  { href: '/reports', label: 'Relatórios', icon: '📈', mod: 'reports' as const },
  { href: '/users', label: 'Usuários', icon: '👥', mod: 'users' as const },
  { href: '/assistant', label: 'Assistente IA', icon: '🤖', mod: 'dashboard' as const },
  { href: '/settings', label: 'Configurações', icon: '⚙️', mod: 'settings' as const },
  { href: '/implantacao', label: 'Implantação', icon: '🚀', mod: 'settings' as const },
];

const isDesktop = () => typeof window !== 'undefined' && window.innerWidth >= 1024;

export function Sidebar() {
  const path = usePathname();
  const { session, logout } = useSession();
  // Começa aberto (igual ao SSR) e ajusta no efeito após montar — evita erro de hidratação.
  const [open, setOpen] = useState<boolean>(true);

  // Ao navegar no celular, fecha o menu automaticamente.
  useEffect(() => {
    if (!isDesktop()) setOpen(false);
  }, [path]);

  const closeOnMobile = () => {
    if (!isDesktop()) setOpen(false);
  };

  return (
    <>
      <button
        className="fixed left-3 top-3 z-50 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-graphite-900 text-lg shadow-lg lg:hidden"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir menu"
      >
        {open ? '✕' : '☰'}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}
      <aside
        className={`${open ? 'translate-x-0' : '-translate-x-full'} fixed z-40 flex h-[100dvh] w-64 max-w-[85vw] flex-col border-r border-white/10 bg-graphite-900 backdrop-blur transition-transform duration-200 lg:static lg:h-screen lg:max-w-none lg:translate-x-0 ${
          open ? '' : 'lg:hidden'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold">F</div>
          <div className="min-w-0">
            <div className="truncate font-bold">Fleet Manager</div>
            <div className="truncate text-xs text-slate-400">{session?.company ?? '—'}</div>
          </div>
          <button className="ml-auto hidden shrink-0 px-2 py-2 text-slate-400 lg:block" onClick={() => setOpen(false)} title="Recolher">⟨</button>
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          {ITEMS.filter((i) => {
            if (!session) return true;
            if (i.roles && !i.roles.includes(session.role)) return false;
            // Motorista: menu enxuto e operacional (o resto segue acessível pelos botões do painel).
            if (session.role === 'motorista') return i.href === '/driver' || ['trips', 'tracking', 'checklists', 'fuel', 'expenses'].includes(i.mod);
            return can(session.permissions, i.mod, 'view');
          }).map((i) => {
            const active = path === i.href || path.startsWith(i.href + '/');
            return (
              <Link
                key={i.href}
                href={i.href}
                onClick={closeOnMobile}
                className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] lg:py-2 lg:text-sm ${active ? 'bg-brand-600/20 text-white ring-1 ring-brand-500/40' : 'text-slate-300 active:bg-white/10 hover:bg-white/5'}`}
              >
                <span className="text-xl lg:text-lg">{i.icon}</span>
                {i.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-xs text-slate-400">
          <div className="mb-1 truncate font-semibold text-slate-200">{session?.name}</div>
          <div className="mb-2">{session?.roleLabel ?? session?.role}</div>
          <button onClick={logout} className="btn-ghost w-full py-2.5 text-xs">Sair</button>
        </div>
      </aside>
      {!open && (
        <button
          className="fixed left-3 top-3 z-40 hidden h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-graphite-900 text-lg lg:flex"
          onClick={() => setOpen(true)}
          title="Expandir"
        >
          ☰
        </button>
      )}
    </>
  );
}
