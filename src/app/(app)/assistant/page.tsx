'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { analyzeLocal } from '@/lib/ai';

export default function Assistant() {
  const s = useFleet();
  useEffect(() => s.hydrate(), [s]);
  const [q, setQ] = useState('Qual veículo gastou mais combustível este mês?');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  async function ask() {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          snapshot: {
            vehicles: s.vehicles.map((v) => ({ id: v.id, plate: v.plate, model: v.model, odometer_km: v.odometer_km })),
            fuelings: s.fuelings.map((f) => ({ vehicle_id: f.vehicle_id, liters: f.liters, total_value: f.total_value, odometer_km: f.odometer_km, fueled_at: f.fueled_at })),
            maintenances: s.maintenances.map((m) => ({ vehicle_id: m.vehicle_id, total_value: m.total_value, serviced_at: m.serviced_at })),
            expenses: s.expenses.map((e) => ({ category: e.category, amount: e.amount })),
            tires: s.tires.map((t) => ({ wear_pct: t.wear_pct, code: t.code })),
            fines: s.fines.map((f) => ({ amount: f.amount, status: f.status })),
          },
        }),
      });
      const json = (await res.json()) as { answer?: string };
      setAnswer(json.answer ?? 'Sem resposta.');
    } catch (e) {
      setAnswer(`Falha: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  const summary = analyzeLocal({
    vehicles: s.vehicles.map((v) => ({ id: v.id, plate: v.plate, model: v.model, odometer_km: v.odometer_km })),
    fuelings: s.fuelings.map((f) => ({ vehicle_id: f.vehicle_id, liters: f.liters, total_value: f.total_value, odometer_km: f.odometer_km, fueled_at: f.fueled_at })),
    maintenances: s.maintenances.map((m) => ({ vehicle_id: m.vehicle_id, total_value: m.total_value, serviced_at: m.serviced_at })),
    expenses: s.expenses.map((e) => ({ category: e.category, amount: e.amount })),
    tires: s.tires.map((t) => ({ wear_pct: t.wear_pct, code: t.code })),
    fines: s.fines.map((f) => ({ amount: f.amount, status: f.status })),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Assistente IA + Dashboard inteligente</h1>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card">
          <div className="mb-1 font-semibold">Resumo gerencial (tempo real)</div>
          <div className="text-sm">Custo total: <b>{summary.totalCost.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b></div>
          <div className="text-sm">km/L médio: <b>{summary.avgKmL != null ? summary.avgKmL.toFixed(2) : '—'}</b></div>
          <ul className="mt-2 space-y-1 text-sm">
            {summary.alerts.map((a, i) => <li key={i}>⚠️ {a}</li>)}
            {summary.recommendations.map((r, i) => <li key={`r${i}`}>💡 {r}</li>)}
          </ul>
        </div>
        <div className="card">
          <div className="mb-1 font-semibold">Pergunte aos dados</div>
          <div className="flex gap-2">
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} />
            <button className="btn-primary" onClick={ask} disabled={loading}>{loading ? '…' : 'Perguntar'}</button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1 text-xs">
            {['Quanto gastamos com manutenção?', 'Quais pneus estão próximos da substituição?', 'Quais motoristas possuem multas pendentes?', 'Gere um relatório mensal'].map((sug) => (
              <button key={sug} className="btn-ghost px-2 py-1" onClick={() => setQ(sug)}>{sug}</button>
            ))}
          </div>
          {answer && <div className="mt-3 whitespace-pre-wrap rounded-xl bg-black/30 p-3 text-sm">{answer}</div>}
        </div>
      </div>
    </div>
  );
}
