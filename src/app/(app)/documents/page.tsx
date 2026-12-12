'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSession } from '@/lib/auth';

export default function Documents() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ title: '', kind: 'CRLV', expires_at: '' });
  const isMotorista = session?.role === 'motorista';
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Documentos (OCR + conferência)</h1>
      {!isMotorista && (
        <div className="card">
          <div className="grid gap-2 md:grid-cols-3">
            <input className="input" placeholder="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {['CRLV', 'CNH', 'Seguro', 'Licenciamento', 'IPVA', 'Empresarial', 'Outro'].map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <input className="input" type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          </div>
          <button
            className="btn-primary mt-3"
            onClick={() => {
              if (!form.title) return alert('Informe o título.');
              s.add('docs', { id: crypto.randomUUID(), title: form.title, kind: form.kind, expires_at: form.expires_at });
              setForm({ title: '', kind: 'CRLV', expires_at: '' });
            }}
          >
            Salvar documento
          </button>
          <p className="mt-2 text-xs text-slate-400">Armazenamento em nuvem (Supabase Storage, pastas por empresa) + OCR com conferência humana. Sem Storage configurado, metadados ficam locais.</p>
        </div>
      )}
      {isMotorista && (
        <div className="card text-sm text-slate-400">Somente leitura — documentos são gerenciados pela gestão.</div>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Título</th><th>Tipo</th><th>Vencimento</th></tr></thead>
          <tbody>{s.docs.map((d) => <tr key={d.id}><td>{d.title}</td><td>{d.kind}</td><td>{d.expires_at}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
