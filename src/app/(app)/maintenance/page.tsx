'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { usePrefill } from '@/lib/use-prefill';
import { useSession } from '@/lib/auth';

export default function Maintenance() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const isMotorista = session?.role === 'motorista';
  const myVehicleId = isMotorista ? (s.vehicles.find((v) => v.responsible_driver_id === session?.driverId)?.id ?? '') : '';

  const list = isMotorista ? s.maintenances.filter((m) => m.vehicle_id === myVehicleId) : s.maintenances;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Manutenção</h1>
      <div className="card">
        <div className="mb-2 font-semibold">{isMotorista ? 'Comunicar problema mecânico do meu cavalo' : 'Nova manutenção'}</div>
        <MaintenanceForm vehicleId={myVehicleId} lockVehicle={isMotorista} />
        <p className="mt-2 text-xs text-slate-400">Preventivas configuráveis por km/data (ex.: óleo a cada 10.000 km). Alertas no Dashboard.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Data</th><th>Veículo</th><th>Serviço</th><th>Tipo</th><th>Valor</th></tr></thead>
          <tbody>
            {list.map((m) => (
              <tr key={m.id}>
                <td>{m.serviced_at}</td>
                <td>{s.vehicles.find((v) => v.id === m.vehicle_id)?.plate}</td>
                <td>{m.service_type}</td>
                <td><span className="badge bg-white/10">{m.kind}</span></td>
                <td>{isMotorista ? '—' : m.total_value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MaintenanceForm({ vehicleId, lockVehicle }: { vehicleId: string; lockVehicle: boolean }) {
  const s = useFleet();
  // serviced_at começa vazio (new Date() no estado inicial quebraria a hidratação SSR).
  const [form, setForm] = useState({ vehicle_id: vehicleId, service_type: '', kind: 'corretiva', total_value: '', serviced_at: '' });
  const prefilled = usePrefill('maintenance', (d) => setForm((f) => ({ ...f, ...d })));
  useEffect(() => {
    if (lockVehicle && vehicleId) setForm((f) => ({ ...f, vehicle_id: vehicleId }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleId, lockVehicle]);
  return (
    <>
      {prefilled && <div className="mb-2 rounded-xl bg-brand-600/15 p-2 text-sm">✨ Pré-preenchido pela Facilidade — confira e salve.</div>}
      <div className="grid gap-2 md:grid-cols-5">
        <select className="input" value={form.vehicle_id} disabled={lockVehicle} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
          <option value="">Veículo</option>
          {s.vehicles.filter((v) => (v.vehicle_type ?? 'Cavalo') !== 'Carreta').map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
        </select>
        <input className="input md:col-span-2" placeholder={lockVehicle ? 'Descreva o problema' : 'Serviço (ex.: troca de óleo)'} value={form.service_type} onChange={(e) => setForm({ ...form, service_type: e.target.value })} />
        <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          <option value="preventiva">Preventiva</option><option value="corretiva">Corretiva</option>
        </select>
        {!lockVehicle && (
          <input className="input" placeholder="Valor R$" inputMode="decimal" value={form.total_value} onChange={(e) => setForm({ ...form, total_value: e.target.value })} />
        )}
        <input className="input" type="date" value={form.serviced_at} onChange={(e) => setForm({ ...form, serviced_at: e.target.value })} />
      </div>
      <button
        className="btn-primary mt-3"
        onClick={() => {
          if (!form.vehicle_id || !form.service_type) return alert('Informe veículo e serviço.');
          s.add('maintenances', { id: crypto.randomUUID(), vehicle_id: form.vehicle_id, service_type: form.service_type, kind: form.kind, total_value: Number(String(form.total_value).replace(',', '.')) || 0, serviced_at: form.serviced_at || new Date().toISOString().slice(0, 10), status: lockVehicle ? 'pendente' : 'concluida' });
          setForm({ vehicle_id: vehicleId, service_type: '', kind: 'corretiva', total_value: '', serviced_at: '' });
          if (lockVehicle) alert('Problema comunicado à gestão.');
        }}
      >
        {lockVehicle ? 'Enviar à gestão' : 'Salvar manutenção'}
      </button>
    </>
  );
}
