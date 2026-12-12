'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';

const ITEMS = ['Pneus', 'Pressão dos pneus', 'Freios', 'Luzes', 'Óleo', 'Água / arrefecimento', 'Retrovisores', 'Documentação', 'Limpadores', 'Lataria'];

export default function Checklists() {
  const s = useFleet();
  useEffect(() => s.hydrate(), [s]);
  const [vehicleId, setVehicleId] = useState('');
  const [marks, setMarks] = useState<Record<string, 'ok' | 'problema'>>({});
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<{ id: string; vehicle: string; hasIssue: boolean; at: string }[]>([]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Checklist pré-viagem</h1>
      <div className="card space-y-2">
        <select className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
          <option value="">Veículo</option>
          {s.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.model}</option>)}
        </select>
        {ITEMS.map((item) => (
          <div key={item} className="flex items-center gap-2 rounded-xl bg-white/[0.03] p-2">
            <span className="flex-1 text-sm">{item}</span>
            {(['ok', 'problema'] as const).map((st) => (
              <button key={st} onClick={() => setMarks({ ...marks, [item]: st })} className={marks[item] === st ? 'btn-primary px-3 py-1 text-xs' : 'btn-ghost px-3 py-1 text-xs'}>
                {st === 'ok' ? '✓ Aprovado' : '⚠ Problema'}
              </button>
            ))}
          </div>
        ))}
        <textarea className="input" rows={2} placeholder="Observações" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button
          className="btn-primary"
          onClick={() => {
            if (!vehicleId) return alert('Selecione o veículo.');
            const hasIssue = Object.values(marks).includes('problema');
            const plate = s.vehicles.find((v) => v.id === vehicleId)?.plate ?? vehicleId;
            setHistory([{ id: crypto.randomUUID(), vehicle: plate, hasIssue, at: new Date().toLocaleString('pt-BR') }, ...history]);
            if (hasIssue) alert('Checklist com PROBLEMA registrado — a gestão decidirá sobre a liberação (não bloqueia automaticamente).');
            else alert('Checklist registrado sem problemas.');
            setMarks({}); setNotes('');
          }}
        >
          Enviar checklist
        </button>
        <p className="text-xs text-slate-400">Problemas geram alerta, mas não bloqueiam a viagem automaticamente (§12).</p>
      </div>
      <div className="card">
        <div className="mb-2 font-semibold">Histórico</div>
        <ul className="text-sm">{history.map((h) => <li key={h.id}>{h.at} — {h.vehicle} — {h.hasIssue ? '⚠ com problema' : '✓ ok'}</li>)}</ul>
      </div>
    </div>
  );
}
