'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSyncStore } from '@/lib/sync';
import { useSession } from '@/lib/auth';
import { ConfirmDelete } from '@/components/ConfirmDelete';

const TIPOS = ['Cavalo', 'Carreta', 'Toco', 'Truck', 'Utilitário', 'Van', 'Outro'];

export default function Vehicles() {
  const s = useFleet();
  const save = useSyncStore((x) => x.save);
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ plate: '', brand: '', model: '', odometer_km: '0', fuel_type: 'Diesel S10', vehicle_type: 'Cavalo', status: 'disponivel', responsible_driver_id: '' });
  const [showForm, setShowForm] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);

  // Motorista não altera cadastro: somente leitura.
  const readOnly = session?.role === 'motorista';

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Veículos</h1>
      {!readOnly && !showForm && (
        <button className="btn-ghost w-full text-sm opacity-70 sm:w-auto" onClick={() => setShowForm(true)}>＋ Adicionar veículo / carreta</button>
      )}
      {!readOnly && showForm && (
        <div className="card">
          <div className="mb-2 flex items-center gap-2 font-semibold"><span className="flex-1">Novo veículo / carreta (motorista fixo só no cavalo)</span><button className="btn-ghost px-2 py-1 text-xs" onClick={() => setShowForm(false)} title="Fechar">✕</button></div>
          <div className="grid gap-2 md:grid-cols-4">
            <input className="input" placeholder="Placa" value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value })} />
            <input className="input" placeholder="Marca" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            <input className="input" placeholder="Modelo" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            <select className="input" value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value, responsible_driver_id: e.target.value === 'Cavalo' ? form.responsible_driver_id : '' })}>
              {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input className="input" placeholder="Km" inputMode="numeric" value={form.odometer_km} onChange={(e) => setForm({ ...form, odometer_km: e.target.value })} />
            <input className="input" placeholder="Combustível" value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} />
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {['ativo', 'disponivel', 'em_viagem', 'em_manutencao', 'inativo', 'vendido'].map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
            <select className="input" value={form.responsible_driver_id} disabled={form.vehicle_type !== 'Cavalo'} onChange={(e) => setForm({ ...form, responsible_driver_id: e.target.value })} title="Motorista fixo (só em cavalos)">
              <option value="">Motorista fixo (só cavalo)</option>
              {s.drivers.filter((d) => d.status === 'ativo').map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </select>
          </div>
          <button
            className="btn-primary mt-3"
            onClick={async () => {
              if (!form.plate || !form.brand || !form.model) return alert('Preencha placa, marca e modelo.');
              const row = { id: crypto.randomUUID(), plate: form.plate.toUpperCase(), brand: form.brand, model: form.model, vehicle_type: form.vehicle_type, odometer_km: Number(form.odometer_km) || 0, fuel_type: form.fuel_type, status: form.status, responsible_driver_id: form.vehicle_type === 'Cavalo' ? form.responsible_driver_id || null : null };
              s.add('vehicles', row);
              await save('vehicles', { ...row, company_id: 'local' });
              setForm({ plate: '', brand: '', model: '', odometer_km: '0', fuel_type: 'Diesel S10', vehicle_type: 'Cavalo', status: 'disponivel', responsible_driver_id: '' });
            setShowForm(false);
            }}
          >
            Salvar veículo
          </button>
        </div>
      )}
      {readOnly && (
        <div className="card text-sm text-slate-400">Somente leitura — o vínculo com seu cavalo é definido pelo gerente. Fale com a gestão para alterações.</div>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Placa</th><th>Tipo</th><th>Marca/Modelo</th><th>Km</th><th>Motorista fixo</th><th>Status</th>{!readOnly && <th>Ações</th>}</tr></thead>
          <tbody>
            {s.vehicles.map((v) => (
              <tr key={v.id}>
                <td className="font-mono font-bold">{v.plate}</td>
                <td><span className="badge bg-white/10">{v.vehicle_type ?? '—'}</span></td>
                <td>{v.brand} {v.model}</td>
                <td>{v.odometer_km.toLocaleString('pt-BR')}</td>
                <td>
                  {readOnly
                    ? (s.drivers.find((d) => d.id === v.responsible_driver_id)?.full_name ?? '—')
                    : (
                      <select
                        className="input w-44"
                        value={v.responsible_driver_id ?? ''}
                        disabled={v.vehicle_type !== 'Cavalo'}
                        onChange={(e) => s.update('vehicles', v.id, { responsible_driver_id: e.target.value || null })}
                        title="Motorista fixo (só em cavalos)"
                      >
                        <option value="">Sem fixo</option>
                        {s.drivers.filter((d) => d.status === 'ativo').map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                      </select>
                    )}
                </td>
                <td><span className="badge bg-white/10">{v.status}</span></td>
                {!readOnly && (
                  <td className="flex gap-1">
                    <select className="input w-36" value={v.status} onChange={(e) => s.update('vehicles', v.id, { status: e.target.value })}>
                      {['ativo', 'disponivel', 'em_viagem', 'em_manutencao', 'inativo', 'vendido'].map((x) => <option key={x} value={x}>{x}</option>)}
                    </select>
                    <button className="btn-ghost px-2" onClick={() => setDelId(v.id)}>🗑</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDelete
        open={delId !== null}
        itemName={delId ? `o veículo ${s.vehicles.find((v) => v.id === delId)?.plate ?? ''}` : 'este veículo'}
        onCancel={() => setDelId(null)}
        onConfirm={() => {
          if (delId) s.remove('vehicles', delId);
          setDelId(null);
        }}
      />
    </div>
  );
}
