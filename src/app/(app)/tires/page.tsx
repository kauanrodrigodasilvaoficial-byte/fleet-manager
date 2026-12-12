'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { usePrefill } from '@/lib/use-prefill';
import { useSession } from '@/lib/auth';

export default function Tires() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ code: '', brand: '', position: '', wear_pct: '', vehicle_id: '' });
  const prefilled = usePrefill('tires', (d) => setForm((f) => ({ ...f, ...d })));
  const isMotorista = session?.role === 'motorista';
  const myVehicleId = isMotorista ? (s.vehicles.find((v) => v.responsible_driver_id === session?.driverId)?.id ?? '') : '';
  const list = isMotorista ? s.tires.filter((t) => t.vehicle_id === myVehicleId) : s.tires;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pneus (controle individual)</h1>
      {!isMotorista && (
        <div className="card">
          {prefilled && <div className="mb-2 rounded-xl bg-brand-600/15 p-2 text-sm">✨ Pré-preenchido pela Facilidade — confira e salve.</div>}
          <div className="grid gap-2 md:grid-cols-5">
            <input className="input" placeholder="Código (etiqueta do pneu)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <input className="input" placeholder="Marca/Modelo" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            <input className="input" placeholder="Posição (ex.: Dianteiro ESQ)" list="posicoes-pneu" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
            <datalist id="posicoes-pneu">
              {['Dianteiro ESQ', 'Dianteiro DIR', 'Traseiro ESQ', 'Traseiro DIR', 'Estepe'].map((p) => <option key={p} value={p} />)}
            </datalist>
            <input className="input" placeholder="Desgaste %" inputMode="numeric" value={form.wear_pct} onChange={(e) => setForm({ ...form, wear_pct: e.target.value })} />
            <select className="input" value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
              <option value="">Veículo / carreta</option>
              {s.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.model} ({v.vehicle_type ?? 'Cavalo'})</option>)}
            </select>
          </div>
          <button
            className="btn-primary mt-3"
            onClick={() => {
              if (!form.code) return alert('Informe o código do pneu.');
              s.add('tires', { id: crypto.randomUUID(), code: form.code, brand: form.brand, position: form.position, wear_pct: Math.min(100, Math.max(0, Number(form.wear_pct) || 0)), status: 'em_uso', vehicle_id: form.vehicle_id || null });
              setForm({ code: '', brand: '', position: '', wear_pct: '', vehicle_id: '' });
            }}
          >
            Salvar pneu
          </button>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Código</th><th>Marca</th><th>Posição/Veículo</th><th>Desgaste</th>{!isMotorista && <th>Ações</th>}</tr></thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td className="font-mono font-bold">{t.code}</td>
                <td>{t.brand}</td>
                <td>{t.position} · {s.vehicles.find((v) => v.id === t.vehicle_id)?.plate ?? 'estoque'}</td>
                <td><span className={`badge ${t.wear_pct >= 80 ? 'bg-red-500/20 text-red-300' : t.wear_pct >= 60 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>{t.wear_pct}%</span></td>
                {!isMotorista && (
                  <td className="flex gap-1">
                    <input className="input w-24" type="number" min={0} max={100} value={t.wear_pct} onChange={(e) => s.update('tires', t.id, { wear_pct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
                    <button className="btn-ghost px-2" onClick={() => s.update('tires', t.id, { status: 'descartado' })}>descartar</button>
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
