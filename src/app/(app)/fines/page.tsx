'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSession } from '@/lib/auth';
import { notify } from '@/lib/notify';

export default function Fines() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ vehicle_id: '', infraction_code: '', amount: '', due_at: '' });
  const isMotorista = session?.role === 'motorista';
  const myVehicleId = isMotorista ? (s.vehicles.find((v) => v.responsible_driver_id === session?.driverId)?.id ?? '') : '';
  // Motorista observa apenas multas do próprio cavalo; não altera nada.
  const list = isMotorista ? s.fines.filter((f) => f.vehicle_id === myVehicleId || f.driver_id === session?.driverId) : s.fines;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Multas (OCR + conferência humana)</h1>
      {!isMotorista && (
        <div className="card">
          <div className="grid gap-2 md:grid-cols-4">
            <select className="input" value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
              <option value="">Veículo</option>
              {s.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </select>
            <input className="input" placeholder="Código infração" value={form.infraction_code} onChange={(e) => setForm({ ...form, infraction_code: e.target.value })} />
            <input className="input" placeholder="Valor R$" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <input className="input" type="date" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} />
          </div>
          <button
            className="btn-primary mt-3"
            onClick={() => {
              if (!form.amount) return alert('Informe o valor.');
              s.add('fines', { id: crypto.randomUUID(), vehicle_id: form.vehicle_id || null, infraction_code: form.infraction_code, amount: Number(String(form.amount).replace(',', '.')) || 0, status: 'pendente', due_at: form.due_at });
              notify({ kind: 'fine', title: 'Multa registrada: R$ ' + (Number(String(form.amount).replace(',', '.')) || 0).toLocaleString('pt-BR'), body: ((s.vehicles.find((v) => v.id === form.vehicle_id)?.plate ?? '') + ' ' + (form.infraction_code || '')).trim(), link: '/fines' });
              setForm({ vehicle_id: '', infraction_code: '', amount: '', due_at: '' });
            }}
          >
            Salvar multa
          </button>
          <p className="mt-2 text-xs text-slate-400">Upload/OCR de autos disponível via API /api/ocr (stub local até configurar provedor). Conferência humana obrigatória antes de confirmar.</p>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Veículo</th><th>Infração</th><th>Valor</th><th>Vencimento</th><th>Status</th></tr></thead>
          <tbody>
            {list.map((f) => (
              <tr key={f.id}>
                <td>{s.vehicles.find((v) => v.id === f.vehicle_id)?.plate ?? '—'}</td>
                <td>{f.infraction_code}</td>
                <td>{f.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                <td>{f.due_at}</td>
                <td>
                  {isMotorista
                    ? <span className="badge bg-white/10">{f.status}</span>
                    : (
                      <select className="input w-44" value={f.status} onChange={(e) => s.update('fines', f.id, { status: e.target.value })}>
                        {['pendente', 'paga', 'em_recurso', 'recurso_deferido', 'recurso_indeferido', 'cancelada'].map((x) => <option key={x} value={x}>{x}</option>)}
                      </select>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
