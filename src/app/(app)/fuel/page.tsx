'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { usePrefill } from '@/lib/use-prefill';
import { useSession } from '@/lib/auth';
import { fileToDataUrl } from '@/lib/photo';
import { flagFueling, kmPerLiter } from '@/lib/business';
import { notify } from '@/lib/notify';

const FUEL_TYPES = ['Diesel S10', 'Diesel S500', 'Arla 32', 'Outro'];

export default function Fuel() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ vehicle_id: '', trip_id: '', fuel_type: 'Diesel S10', liters: '', price: '', odometer_km: '', station: '', photo_data: '' });
  const [typeFilter, setTypeFilter] = useState('todos');
  const prefilled = usePrefill('fuel', (d) => setForm((f) => ({ ...f, ...d })));

  const isMotorista = session?.role === 'motorista';
  const myVehicleId = isMotorista ? (s.vehicles.find((v) => v.responsible_driver_id === session?.driverId)?.id ?? '') : '';

  useEffect(() => {
    if (isMotorista && myVehicleId && !form.vehicle_id) setForm((f) => ({ ...f, vehicle_id: myVehicleId }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myVehicleId, isMotorista]);

  // Viagens abertas do veículo escolhido (para vincular o abastecimento à viagem).
  const openTrips = s.trips.filter((t) => (form.vehicle_id ? t.vehicle_id === form.vehicle_id : true) && ['aprovada', 'em_andamento', 'solicitada', 'aguardando_aprovacao'].includes(t.status));

  const rows = s.fuelings
    .filter((f) => (!isMotorista || f.vehicle_id === myVehicleId) && (typeFilter === 'todos' || (f.fuel_type ?? 'Diesel S10') === typeFilter))
    .slice()
    .reverse();

  const totals = rows.reduce((a, f) => ({ liters: a.liters + f.liters, value: a.value + f.total_value }), { liters: 0, value: 0 });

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
      <h1 className="text-2xl font-bold">Combustível + Arla 32</h1>
      <div className="card">
        <div className="mb-2 font-semibold">Registrar abastecimento (com foto do comprovante)</div>
        {prefilled && <div className="mb-2 rounded-xl bg-brand-600/15 p-2 text-sm">✨ Pré-preenchido pela Facilidade — confira e salve.</div>}
        <div className="grid gap-2 md:grid-cols-3">
          <select className="input" value={form.vehicle_id} disabled={isMotorista} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value, trip_id: '' })}>
            <option value="">Veículo</option>
            {s.vehicles.filter((v) => (v.vehicle_type ?? 'Cavalo') !== 'Carreta').map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}
          </select>
          <select className="input" value={form.trip_id} onChange={(e) => setForm({ ...form, trip_id: e.target.value })}>
            <option value="">Viagem (vincula à planilha)</option>
            {openTrips.map((t) => <option key={t.id} value={t.id}>{t.destination} — {t.status}</option>)}
          </select>
          <select className="input" value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}>
            {FUEL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="input" placeholder="Litros" inputMode="decimal" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} />
          <input className="input" placeholder="R$/L" inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input className="input" placeholder="Hodômetro" inputMode="numeric" value={form.odometer_km} onChange={(e) => setForm({ ...form, odometer_km: e.target.value })} />
          <input className="input" placeholder="Posto" value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} />
          <label className="btn-ghost cursor-pointer">
            📷 {form.photo_data ? 'Trocar foto' : 'Foto do comprovante'}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void onPhoto(e.target.files?.[0])} />
          </label>
          {form.photo_data && <img src={form.photo_data} alt="Comprovante" className="h-20 w-20 rounded-xl object-cover" />}
        </div>
        <button
          className="btn-primary mt-3"
          onClick={() => {
            const liters = Number(String(form.liters).replace(',', '.'));
            const price = Number(String(form.price).replace(',', '.'));
            const odo = Number(form.odometer_km);
            if (!form.vehicle_id || !liters || !price || !odo) return alert('Preencha veículo, litros, preço e hodômetro.');
            if (liters <= 0 || price <= 0 || odo <= 0) return alert('Litros, preço e hodômetro precisam ser maiores que zero.');
            const prev = s.fuelings.filter((f) => f.vehicle_id === form.vehicle_id && (f.fuel_type ?? 'Diesel S10') === form.fuel_type).sort((a, b) => a.odometer_km - b.odometer_km).at(-1);
            const kmL = form.fuel_type === 'Arla 32' ? null : prev ? kmPerLiter({ odometer_km: prev.odometer_km }, { odometer_km: odo, liters }) : null;
            const flag = form.fuel_type === 'Arla 32' ? null : flagFueling({ odometer_km: odo, liters, fueled_at: new Date().toISOString() }, prev ? { odometer_km: prev.odometer_km, fueled_at: prev.fueled_at } : null, kmL);
            s.add('fuelings', { id: crypto.randomUUID(), vehicle_id: form.vehicle_id, trip_id: form.trip_id || null, fuel_type: form.fuel_type, liters, price_per_liter: price, total_value: liters * price, odometer_km: odo, fueled_at: new Date().toISOString(), station: form.station, photo_data: form.photo_data || null, flag_reason: flag });
            if (flag) { notify({ kind: 'fuel', title: 'Abastecimento para conferir', body: String(flag), link: '/fuel' }); alert(`Sinalizado para análise (sem acusação automática): ${flag}`); }
            setForm({ vehicle_id: isMotorista ? myVehicleId : '', trip_id: '', fuel_type: 'Diesel S10', liters: '', price: '', odometer_km: '', station: '', photo_data: '' });
          }}
        >
          Salvar abastecimento
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {['todos', ...FUEL_TYPES].map((f) => (
          <button key={f} onClick={() => setTypeFilter(f)} className={typeFilter === f ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-ghost px-3 py-1.5 text-xs'}>{f}</button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Data</th><th>Veículo</th><th>Viagem</th><th>Tipo</th><th>Litros</th><th>Total</th><th>km/L</th><th>Comprovante</th><th>Alerta</th></tr></thead>
          <tbody>
            {rows.map((f) => {
              const prevList = [...s.fuelings].reverse().filter((x) => x.vehicle_id === f.vehicle_id && (x.fuel_type ?? '') === (f.fuel_type ?? '') && x.odometer_km < f.odometer_km);
              const kmL = (f.fuel_type ?? 'Diesel S10') === 'Arla 32' ? null : prevList.length ? kmPerLiter({ odometer_km: prevList[prevList.length - 1].odometer_km }, { odometer_km: f.odometer_km, liters: f.liters }) : null;
              const plate = s.vehicles.find((v) => v.id === f.vehicle_id)?.plate ?? '—';
              const trip = s.trips.find((t) => t.id === f.trip_id);
              return (
                <tr key={f.id}>
                  <td>{new Date(f.fueled_at).toLocaleString('pt-BR')}</td>
                  <td>{plate}</td>
                  <td>{trip ? trip.destination : '—'}</td>
                  <td><span className="badge bg-white/10">{f.fuel_type ?? 'Diesel S10'}</span></td>
                  <td>{f.liters}</td>
                  <td>{f.total_value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                  <td>{kmL != null ? kmL.toFixed(2) : '—'}</td>
                  <td>{f.photo_data ? <a href={f.photo_data} target="_blank" rel="noreferrer"><img src={f.photo_data} alt="Comprovante" className="h-10 w-10 rounded-lg object-cover" /></a> : <span className="text-slate-600">—</span>}</td>
                  <td className="text-amber-300">{f.flag_reason ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-2 text-sm text-slate-300">
          Total no filtro: <b>{totals.liters.toLocaleString('pt-BR')} L</b> · <b>{totals.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b>
        </div>
      </div>
    </div>
  );
}
