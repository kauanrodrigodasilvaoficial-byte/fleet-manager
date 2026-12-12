'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { usePrefill } from '@/lib/use-prefill';

export default function Wash() {
  const s = useFleet();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ vehicle_id: '', provider: '', amount: '' });
  const prefilled = usePrefill('wash', (d) => setForm((f) => ({ ...f, ...d })));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Lavagem e limpeza</h1>
      <div className="card">
        {prefilled && <div className="mb-2 rounded-xl bg-brand-600/15 p-2 text-sm">✨ Pré-preenchido pela Facilidade — confira e salve.</div>}
        <div className="grid gap-2 md:grid-cols-3">
          <select className="input" value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
            <option value="">Veículo / carreta</option>
            {s.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.model} ({v.vehicle_type ?? 'Cavalo'})</option>)}
          </select>
          <input className="input" placeholder="Prestador" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
          <input className="input" placeholder="Valor R$" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </div>
        <button
          className="btn-primary mt-3"
          onClick={() => {
            if (!form.vehicle_id) return alert('Selecione o veículo.');
            s.add('washes', { id: crypto.randomUUID(), vehicle_id: form.vehicle_id, washed_at: new Date().toISOString().slice(0, 10), provider: form.provider, amount: Number(String(form.amount).replace(',', '.')) || 0 });
            setForm({ vehicle_id: '', provider: '', amount: '' });
          }}
        >
          Salvar lavagem
        </button>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Data</th><th>Veículo</th><th>Prestador</th><th>Valor</th></tr></thead>
          <tbody>
            {s.washes.map((w) => (
              <tr key={w.id}>
                <td>{w.washed_at}</td>
                <td>{s.vehicles.find((v) => v.id === w.vehicle_id)?.plate}</td>
                <td>{w.provider}</td>
                <td>{w.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
