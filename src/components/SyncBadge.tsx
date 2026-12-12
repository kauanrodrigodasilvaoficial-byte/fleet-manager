'use client';
import { useEffect } from 'react';
import { useSyncStore } from '@/lib/sync';
import { isSupabaseConfigured } from '@/lib/supabase';

const LABEL: Record<string, string> = {
  sincronizado: '● Sincronizado',
  aguardando: '● Aguardando sincronização',
  sincronizando: '● Sincronizando…',
  erro: '● Erro de sincronização',
};

export function SyncBadge() {
  const { state, pending, refresh } = useSyncStore();
  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 5000);
    const on = () => void refresh();
    window.addEventListener('online', on);
    window.addEventListener('offline', on);
    return () => {
      clearInterval(id);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', on);
    };
  }, [refresh]);
  const color =
    state === 'sincronizado' ? 'bg-emerald-500/15 text-emerald-300' : state === 'erro' ? 'bg-red-500/15 text-red-300' : 'bg-amber-500/15 text-amber-300';
  return (
    <span className={`badge ${color}`} title={isSupabaseConfigured() ? 'Supabase configurado' : 'Modo local (sem Supabase) — dados em IndexedDB/localStorage'}>
      {LABEL[state]} {pending > 0 ? `(${pending})` : ''}
      {!isSupabaseConfigured() ? ' · local' : ''}
    </span>
  );
}
