'use client';
import { useState } from 'react';

interface Occ { id: string; title: string; kind: string; at: string; status: string }

export default function Occurrences() {
  const [list, setList] = useState<Occ[]>([]);
  const [form, setForm] = useState({ title: '', kind: 'incidente' });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Ocorrências</h1>
      <div className="card">
        <div className="grid gap-2 md:grid-cols-3">
          <input className="input" placeholder="Descreva a ocorrência" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            {['incidente', 'acidente', 'avaria', 'atraso', 'outros'].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <button
            className="btn-primary"
            onClick={() => {
              if (!form.title) return alert('Descreva a ocorrência.');
              setList([{ id: crypto.randomUUID(), title: form.title, kind: form.kind, at: new Date().toLocaleString('pt-BR'), status: 'aberta' }, ...list]);
              setForm({ title: '', kind: 'incidente' });
            }}
          >
            Registrar (funciona offline)
          </button>
        </div>
      </div>
      <div className="card">
        <ul className="space-y-1 text-sm">
          {list.map((o) => <li key={o.id}>⚠️ {o.at} — [{o.kind}] {o.title} <span className="badge bg-white/10">{o.status}</span></li>)}
          {!list.length && <li className="text-slate-500">Nenhuma ocorrência registrada.</li>}
        </ul>
      </div>
    </div>
  );
}
