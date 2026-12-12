'use client';
import { useState } from 'react';
import { useSession } from '@/lib/auth';
import { getBrowserClient, isSupabaseConfigured } from '@/lib/supabase';
import { verifyLocalDeletePassword } from '@/lib/delete-guard';

// Modal de confirmação de exclusão com senha.
// Uso: <ConfirmDelete open itemName onCancel onConfirm /> — só chama onConfirm com senha válida.
export function ConfirmDelete({
  open,
  itemName,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  itemName: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { session } = useSession();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function doConfirm() {
    setErr('');
    if (!pw) {
      setErr('Digite a senha para confirmar.');
      return;
    }
    setBusy(true);
    try {
      if (isSupabaseConfigured() && session) {
        const sb = getBrowserClient();
        if (!sb) {
          setErr('Integração indisponível. Tente novamente.');
          return;
        }
        const { error } = await sb.auth.signInWithPassword({ email: session.email, password: pw });
        if (error) {
          setErr('Senha incorreta. Nada foi apagado.');
          return;
        }
      } else if (!verifyLocalDeletePassword(pw)) {
        setErr('Senha incorreta. Nada foi apagado.');
        return;
      }
      setPw('');
      onConfirm();
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setPw('');
    setErr('');
    onCancel();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={close}>
      <div className="card w-full max-w-sm !border-red-500/40" onClick={(e) => e.stopPropagation()}>
        <div className="text-lg font-bold text-red-300">⚠️ Confirmar exclusão</div>
        <p className="mt-1 text-sm text-slate-300">
          Tem certeza que deseja apagar <b>{itemName}</b>? Esta ação não pode ser desfeita.
        </p>
        <label className="mt-3 block text-xs text-slate-400">
          {isSupabaseConfigured() ? 'Senha da sua conta' : 'Senha de exclusão (Configurações › Segurança)'}
        </label>
        <input
          className="input mt-1"
          type="password"
          placeholder="Digite a senha"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void doConfirm()}
          autoFocus
        />
        {err && <div className="mt-2 rounded-xl bg-red-500/10 p-2 text-sm text-red-300">{err}</div>}
        <div className="mt-3 flex gap-2">
          <button className="btn-ghost flex-1" onClick={close} disabled={busy}>Cancelar</button>
          <button className="btn-primary flex-1 !bg-red-600 hover:!bg-red-500" onClick={() => void doConfirm()} disabled={busy}>
            {busy ? 'Verificando…' : 'Apagar'}
          </button>
        </div>
      </div>
    </div>
  );
}
