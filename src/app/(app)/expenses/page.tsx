'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { usePrefill } from '@/lib/use-prefill';
import { useSession } from '@/lib/auth';
import { fileToDataUrl } from '@/lib/photo';
import { notify } from '@/lib/notify';

export default function Expenses() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ trip_id: '', category: 'pedagio', amount: '', description: '', photo_data: '' });
  const prefilled = usePrefill('expenses', (d) => setForm((f) => ({ ...f, ...d })));
  const isMotorista = session?.role === 'motorista';
  // Motorista lança e acompanha apenas despesas das próprias viagens.
  const myTripIds = isMotorista && session?.driverId ? new Set(s.trips.filter((t) => t.driver_id === session.driverId).map((t) => t.id)) : null;
  const tripOptions = myTripIds ? s.trips.filter((t) => myTripIds.has(t.id)) : s.trips;
  const list = myTripIds ? s.expenses.filter((e) => (e.trip_id && myTripIds.has(e.trip_id)) || !e.trip_id) : s.expenses;

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setForm((f) => ({ ...f, photo_data: dataUrl }));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Falha ao ler a foto');
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Despesas de viagem</h1>
      {prefilled && <div className="rounded-xl bg-brand-600/15 p-2 text-sm">✨ Pré-preenchido pela Facilidade — confira e salve.</div>}
      <div className="card">
        <div className="grid gap-2 md:grid-cols-4">
          <select className="input" value={form.trip_id} onChange={(e) => setForm({ ...form, trip_id: e.target.value })}>
            <option value="">Viagem</option>
            {tripOptions.map((t) => <option key={t.id} value={t.id}>{t.destination}</option>)}
          </select>
          <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {['pedagio', 'alimentacao', 'estacionamento', 'hospedagem', 'outros', 'combustivel', 'manutencao'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input className="input" placeholder="Valor R$" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input className="input" placeholder="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="btn-ghost cursor-pointer md:col-span-2">
            📷 {form.photo_data ? 'Trocar foto do comprovante' : 'Foto do comprovante'}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void onPhoto(e.target.files?.[0])} />
          </label>
          {form.photo_data && <img src={form.photo_data} alt="Comprovante" className="h-20 w-20 rounded-xl object-cover" />}
        </div>
        <button
          className="btn-primary mt-3"
          onClick={() => {
            if (!form.amount) return alert('Informe o valor.');
            s.add('expenses', { id: crypto.randomUUID(), trip_id: form.trip_id || undefined, category: form.category, amount: Number(String(form.amount).replace(',', '.')) || 0, spent_at: new Date().toISOString().slice(0, 10), status: 'pendente', description: form.description, photo_data: form.photo_data || null });
            notify({ kind: 'expense', title: 'Nova despesa: R$ ' + (Number(String(form.amount).replace(',', '.')) || 0).toLocaleString('pt-BR'), body: (s.trips.find((t) => t.id === form.trip_id)?.destination ?? 'Sem viagem') + ' · aguardando aprovação', link: '/expenses' });
            setForm({ trip_id: '', category: 'pedagio', amount: '', description: '', photo_data: '' });
          }}
        >
          Salvar despesa
        </button>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Data</th><th>Categoria</th><th>Valor</th><th>Comprovante</th><th>Status</th>{!isMotorista && <th>Ações</th>}</tr></thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.id}>
                <td>{e.spent_at}</td>
                <td>{e.category}</td>
                <td>{e.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                <td>{e.photo_data ? <a href={e.photo_data} target="_blank" rel="noreferrer"><img src={e.photo_data} alt="Comprovante" className="h-10 w-10 rounded-lg object-cover" /></a> : <span className="text-slate-600">—</span>}</td>
                <td><span className="badge bg-white/10">{e.status}</span></td>
                {!isMotorista && (
                  <td className="flex gap-1">
                    {['aprovada', 'rejeitada', 'correcao_solicitada', 'finalizada'].map((st) => (
                      <button key={st} className="btn-ghost px-2 py-1 text-xs" onClick={() => { s.update('expenses', e.id, { status: st }); notify({ kind: 'expense', title: 'Despesa ' + st + ': R$ ' + e.amount.toLocaleString('pt-BR'), link: '/expenses' }); }}>{st}</button>
                    ))}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
