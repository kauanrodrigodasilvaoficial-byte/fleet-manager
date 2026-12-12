'use client';
import { useState } from 'react';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useSession } from '@/lib/auth';
import { DEFAULT_PERMISSIONS } from '@/lib/permissions';
import { getDeletePassword, setDeletePassword } from '@/lib/delete-guard';
import { ConfirmDelete } from '@/components/ConfirmDelete';

export default function Settings() {
  const { session } = useSession();
  const [tab, setTab] = useState('geral');
  const [showReset, setShowReset] = useState(false);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Configurações</h1>
      <div className="flex flex-wrap gap-2">
        {['geral', 'usuarios', 'seguranca', 'whatsapp', 'ia', 'ocr', 'backup'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? 'btn-primary px-3' : 'btn-ghost px-3'}>{t}</button>
        ))}
      </div>
      {tab === 'geral' && (
        <div className="card space-y-1 text-sm">
          <div><b>Empresa:</b> {session?.company}</div>
          <div><b>Perfil:</b> {session?.role}</div>
          <div><b>Supabase:</b> {isSupabaseConfigured() ? 'configurado' : 'NÃO configurado — rodando local/offline (ver docs/configuracao-supabase.md)'}</div>
          <div><b>IA:</b> {process.env.NEXT_PUBLIC_AI ?? 'motor local ativo; defina AI_API_KEY no servidor para generativa'}</div>
          <div><b>PWA:</b> instalável (manifest + service worker ativos)</div>
          <button className="btn-ghost mt-2" onClick={() => setShowReset(true)}>🧹 Reiniciar dados de demonstração</button>
        </div>
      )}
      {tab === 'usuarios' && (
        <div className="card text-sm">
          <div className="mb-2 font-semibold">Perfis e permissões (matriz padrão)</div>
          <pre className="max-h-96 overflow-auto rounded-xl bg-black/40 p-3 text-xs">{JSON.stringify(DEFAULT_PERMISSIONS, null, 2)}</pre>
          <p className="mt-2 text-xs text-slate-400">O admin personaliza por usuário (tabela profiles.permissions). Motorista tem acesso operacional completo permitido.</p>
        </div>
      )}
      {tab === 'seguranca' && <SecurityTab />}
      {tab === 'whatsapp' && (
        <div className="card text-sm space-y-1">
          <div className="font-semibold">WhatsApp Business (API oficial)</div>
          <p className="text-slate-400">Configure no servidor: WHATSAPP_PROVIDER, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN. Painel: número, destinatários, eventos, modelos, histórico (tabela whatsapp_log). Webhook em /api/whatsapp/webhook. Detalhes em docs/configuracao-whatsapp.md.</p>
        </div>
      )}
      {tab === 'ia' && (
        <div className="card text-sm space-y-1">
          <div className="font-semibold">IA intercambiável</div>
          <p className="text-slate-400">Variáveis: AI_PROVIDER, AI_API_KEY, AI_MODEL, AI_MAX_MONTHLY_CALLS. Camada em src/lib/ai.ts + API /api/ai/assistant com controle de consumo (tabela ai_usage). Sem chave: motor local de heurísticas.</p>
        </div>
      )}
      {tab === 'ocr' && (
        <div className="card text-sm space-y-1">
          <div className="font-semibold">OCR intercambiável</div>
          <p className="text-slate-400">Variáveis: OCR_PROVIDER, OCR_API_KEY, OCR_API_URL. API /api/ocr. Extração nunca é definitiva sem conferência humana (ocr_confirmed).</p>
        </div>
      )}
      {tab === 'backup' && (
        <div className="card text-sm space-y-1">
          <div className="font-semibold">Backup e LGPD</div>
          <p className="text-slate-400">Backup: pg_dump diário + PITR no Supabase + retenção 30 dias (ver docs/backup-lgpd.md). LGPD: minimização, controle de acesso por permissão, retenção e exclusão de dados pessoais sob solicitação.</p>
        </div>
      )}
      <ConfirmDelete
        open={showReset}
        itemName="TODOS os dados do app (volta aos dados de demonstração)"
        onCancel={() => setShowReset(false)}
        onConfirm={() => {
          try {
            Object.keys(localStorage).filter((k) => k.startsWith('fleet.')).forEach((k) => localStorage.removeItem(k));
          } catch { /* ignore */ }
          location.reload();
        }}
      />
    </div>
  );
}

function SecurityTab() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [isDefault, setIsDefault] = useState(() => getDeletePassword() === 'fleet123');

  function save() {
    setMsg('');
    if (getDeletePassword() !== current) {
      setMsg('Senha atual incorreta.');
      return;
    }
    if (next.length < 4) {
      setMsg('A nova senha precisa de ao menos 4 caracteres.');
      return;
    }
    if (next !== confirm) {
      setMsg('A confirmação não confere.');
      return;
    }
    setDeletePassword(next);
    setCurrent('');
    setNext('');
    setConfirm('');
    setIsDefault(next === 'fleet123');
    setMsg('Senha de exclusão atualizada. ✓');
  }

  return (
    <div className="card space-y-2 text-sm">
      <div className="font-semibold">🔒 Senha de confirmação de exclusão</div>
      <p className="text-slate-400">
        Antes de apagar qualquer registro (veículo, depósito…), o sistema pede esta senha — evita exclusão sem querer.
        {isSupabaseConfigured()
          ? ' Com Supabase configurado, vale a senha da sua conta (reautenticação).'
          : ' No modo local, vale a senha abaixo.'}
      </p>
      {isDefault && !isSupabaseConfigured() && (
        <div className="rounded-xl bg-amber-500/10 p-2 text-amber-200">Você ainda usa a senha padrão (<b>fleet123</b>). Troque aqui ao lado.</div>
      )}
      <input className="input" type="password" placeholder="Senha atual" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <div className="grid gap-2 md:grid-cols-2">
        <input className="input" type="password" placeholder="Nova senha" value={next} onChange={(e) => setNext(e.target.value)} />
        <input className="input" type="password" placeholder="Confirmar nova senha" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      {msg && <div className="rounded-xl bg-white/5 p-2">{msg}</div>}
      <button className="btn-primary" onClick={save}>Atualizar senha</button>
    </div>
  );
}
