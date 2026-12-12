'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadNotifications, markAllRead, unreadCount, type AppNotification } from '@/lib/notify';

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);

  const refresh = () => {
    try {
      setItems(loadNotifications().slice(0, 15));
      setUnread(unreadCount());
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    refresh();
    const h = () => refresh();
    window.addEventListener('fleet:notify', h);
    window.addEventListener('focus', h);
    return () => {
      window.removeEventListener('fleet:notify', h);
      window.removeEventListener('focus', h);
    };
  }, []);

  return (
    <div className="relative">
      <button
        className="btn-ghost relative px-3"
        onClick={() => setOpen((v) => !v)}
        title="Notificações"
        aria-label="Notificações"
      >
        🔔
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="card absolute right-0 z-50 max-h-[70vh] w-80 overflow-y-auto !p-2">
            <div className="mb-1 flex items-center">
              <span className="font-semibold">Notificações</span>
              <span className="flex-1" />
              <button
                className="text-xs text-slate-400 underline"
                onClick={() => {
                  markAllRead();
                  refresh();
                }}
              >
                Marcar lidas
              </button>
            </div>
            {items.length === 0 && <div className="p-2 text-sm text-slate-500">Nenhuma notificação ainda. Movimentações (viagens, aprovações, despesas, manutenções) aparecem aqui.</div>}
            <ul className="space-y-1">
              {items.map((n) => (
                <li key={n.id} className={`rounded-xl p-2 text-sm ${n.read ? 'bg-white/[0.02] text-slate-400' : 'bg-brand-600/10'}`}>
                  {n.link ? (
                    <Link href={n.link} onClick={() => setOpen(false)} className="font-semibold underline decoration-dotted underline-offset-2">
                      {n.title}
                    </Link>
                  ) : (
                    <span className="font-semibold">{n.title}</span>
                  )}
                  {n.body && <div className="text-xs">{n.body}</div>}
                  <div className="mt-0.5 text-[11px] text-slate-500">{new Date(n.at).toLocaleString('pt-BR')}</div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
