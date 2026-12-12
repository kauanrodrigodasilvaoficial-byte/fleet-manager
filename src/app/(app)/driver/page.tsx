'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSession } from '@/lib/auth';
import { useSyncStore } from '@/lib/sync';
import { notify } from '@/lib/notify';

// Painel simplificado do motorista: meu cavalo, minhas viagens, meus gastos e ações rápidas.
// Gestores que abrirem esta página escolhem qual motorista visualizar.
export default function DriverHome() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [picked, setPicked] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const [odoStart, setOdoStart] = useState('');
  const [concludingId, setConcludingId] = useState<string | null>(null);
  const [odoEnd, setOdoEnd] = useState('');
  const [actErr, setActErr] = useState('');
  const [odo, setOdo] = useState('');
  const save = useSyncStore((x) => x.save);

  const driverId = session?.driverId ?? picked ?? s.drivers[0]?.id ?? '';
  const driver = s.drivers.find((d) => d.id === driverId);
  const vehicle = s.vehicles.find((v) => v.responsible_driver_id === driverId);
  const myTrips = s.trips
    .filter((t) => t.driver_id === driverId)
    .slice()
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const activeTrip = myTrips.find((t) => t.status === 'em_andamento');
  const waitingTrip = myTrips.find((t) => t.status === 'aguardando_aprovacao' || t.status === 'solicitada');

  const cnhAlert = driver?.cnh_expires_at && driver.cnh_expires_at < '2026-03-01';

  // Meus gastos: diesel + Arla 32 no meu cavalo + despesas das minhas viagens.
  const myTripIds = new Set(myTrips.map((t) => t.id));
  const myFuel = s.fuelings.filter((f) => vehicle && f.vehicle_id === vehicle.id);
  const dieselTotal = myFuel.filter((f) => (f.fuel_type ?? 'Diesel S10') !== 'Arla 32').reduce((a, b) => a + b.total_value, 0);
  const arlaTotal = myFuel.filter((f) => (f.fuel_type ?? '') === 'Arla 32').reduce((a, b) => a + b.total_value, 0);
  const arlaLiters = myFuel.filter((f) => (f.fuel_type ?? '') === 'Arla 32').reduce((a, b) => a + b.liters, 0);
  const expTotal = s.expenses.filter((e) => e.trip_id && myTripIds.has(e.trip_id)).reduce((a, b) => a + b.amount, 0);

  const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const actions = [
    { href: '/tracking', icon: '📍', label: 'Iniciar / encerrar viagem' },
    { href: '/fuel', icon: '⛽', label: 'Registrar abastecimento' },
    { href: '/checklists', icon: '✅', label: 'Fazer checklist' },
    { href: '/expenses', icon: '💸', label: 'Lançar despesa' },
    { href: '/occurrences', icon: '⚠️', label: 'Registrar ocorrência' },
    { href: '/trips', icon: '🗺️', label: 'Solicitar viagem' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold">Olá, {driver?.full_name.split(' ')[0] ?? session?.name ?? 'motorista'} 👋</h1>
        {!session?.driverId && (
          <select className="input w-56" value={driverId} onChange={(e) => setPicked(e.target.value)} title="Visualizar como">
            {s.drivers.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
          </select>
        )}
      </div>

      {cnhAlert && (
        <div className="card border-amber-500/40 bg-amber-500/10 text-sm text-amber-200">
          🪪 Sua CNH vence em {driver?.cnh_expires_at}. Procure a gestão para regularizar.
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-4">
        <div className="card">
          <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">Meu cavalo</div>
          {vehicle ? (
            <>
              <div className="font-mono text-2xl font-bold">{vehicle.plate}</div>
              <div className="text-sm text-slate-300">{vehicle.brand} {vehicle.model} · {vehicle.odometer_km.toLocaleString('pt-BR')} km</div>
              <div className="mt-1"><span className="badge bg-white/10">{vehicle.status.replace('_', ' ')}</span></div>
            </>
          ) : (
            <div className="text-sm text-slate-400">Nenhum cavalo fixo vinculado. Fale com a gestão.</div>
          )}
        </div>
        <div className="card">
          <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">Meus gastos</div>
          <div className="text-sm">⛽ Diesel: <b>{money(dieselTotal)}</b></div>
          <div className="text-sm">🧪 Arla 32: <b>{money(arlaTotal)}</b> ({arlaLiters.toLocaleString('pt-BR')} L)</div>
          <div className="text-sm">💸 Despesas de viagem: <b>{money(expTotal)}</b></div>
          <div className="mt-1 text-sm">Total: <b>{money(dieselTotal + arlaTotal + expTotal)}</b></div>
        </div>
        <div className="card">
          <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">Situação</div>
          {activeTrip ? (
            <div className="text-sm">🟢 Em viagem: <b>{activeTrip.destination}</b> <Link className="underline" href="/tracking">abrir rastreio</Link></div>
          ) : waitingTrip ? (
            <div className="text-sm">🟡 Aguardando aprovação: <b>{waitingTrip.destination}</b></div>
          ) : (
            <div className="text-sm text-slate-400">Sem viagem ativa. Solicite uma abaixo. 👇</div>
          )}
          <div className="mt-2 text-sm text-slate-400">{myTrips.length} viagem(ns) no seu histórico.</div>
        </div>
        <div className="card">
          <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">Hodômetro do cavalo</div>
          <div className="text-sm text-slate-300">Atual: <b>{vehicle ? vehicle.odometer_km.toLocaleString('pt-BR') : '—'} km</b></div>
          <div className="mt-2 flex gap-2">
            <input className="input" placeholder="Novo km" inputMode="numeric" value={odo} onChange={(e) => setOdo(e.target.value)} />
            <button
              className="btn-primary px-4"
              onClick={async () => {
                const v = Number(odo);
                if (!vehicle || !v || v <= vehicle.odometer_km) return alert('Informe um km maior que o atual.');
                s.update('vehicles', vehicle.id, { odometer_km: v });
                await save('vehicles', { ...vehicle, odometer_km: v, company_id: 'local' });
                setOdo('');
              }}
            >
              ✓
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">A distância oficial da viagem é o hodômetro.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {actions.map((a) => (
          <Link key={a.href} href={a.href} className="card flex items-center gap-3 !p-4 text-base font-semibold active:scale-[0.98]">
            <span className="text-2xl">{a.icon}</span>
            {a.label}
          </Link>
        ))}
      </div>

      <div className="card">
        <div className="mb-2 font-semibold">Minhas viagens</div>
        {actErr && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-2 text-sm text-red-200">⚠️ {actErr}</div>}
        {myTrips.length === 0 && <div className="text-sm text-slate-500">Nenhuma viagem ainda.</div>}
        <ul className="space-y-2">
          {myTrips.slice(0, 8).map((t) => {
            const trailer = s.vehicles.find((v) => v.id === t.trailer_id);
            return (
              <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.03] p-2 text-sm">
                <span className="flex-1">{t.origin ? `${t.origin} → ` : ''}<b>{t.destination}</b> · {new Date(t.starts_at).toLocaleString('pt-BR')}{trailer ? ` · 🚛+${trailer.plate}` : ''}</span>
                <span className="badge bg-white/10">{t.status}</span>
                {startingId === t.id && (
                  <span className="flex items-center gap-1">
                    <input className="input w-28" placeholder="Km inicial" inputMode="numeric" value={odoStart} onChange={(e) => setOdoStart(e.target.value)} />
                    <button className="btn-primary px-2 py-1 text-xs" onClick={() => {
                      const v = Number(odoStart);
                      if (!v || v <= 0) { setActErr('Informe o hodômetro inicial.'); return; }
                      s.update('trips', t.id, { status: 'em_andamento', odometer_start: v, starts_at: new Date().toISOString() });
                      notify({ kind: 'trip', title: 'Viagem iniciada: ' + t.destination, body: 'Hodômetro inicial ' + v.toLocaleString('pt-BR') + ' km', link: '/tracking' });
                      setStartingId(null); setOdoStart(''); setActErr('');
                    }}>OK</button>
                    <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setStartingId(null)}>X</button>
                  </span>
                )}
                {concludingId === t.id && (
                  <span className="flex items-center gap-1">
                    <input className="input w-28" placeholder="Km final" inputMode="numeric" value={odoEnd} onChange={(e) => setOdoEnd(e.target.value)} />
                    <button className="btn-ghost px-2 py-1 text-xs" onClick={() => {
                      const v = Number(odoEnd);
                      const startKm = t.odometer_start ?? null;
                      if (!v || v <= 0) { setActErr('Informe o hodômetro final.'); return; }
                      if (startKm != null && v <= startKm) { setActErr('Km final precisa ser maior que o inicial (' + startKm.toLocaleString('pt-BR') + ' km).'); return; }
                      s.update('trips', t.id, { status: 'concluida', ends_at: new Date().toISOString(), odometer_end: v });
                      if (t.vehicle_id) s.update('vehicles', t.vehicle_id, { odometer_km: v, status: 'disponivel' });
                      notify({ kind: 'trip', title: 'Viagem concluída: ' + t.destination, link: '/trips' });
                      setConcludingId(null); setOdoEnd(''); setActErr('');
                    }}>OK</button>
                    <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setConcludingId(null)}>X</button>
                  </span>
                )}
                {t.status === 'aprovada' && startingId !== t.id && (
                  <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => { setStartingId(t.id); setOdoStart(''); setActErr(''); }}>▶ Iniciar</button>
                )}
                {t.status === 'em_andamento' && concludingId !== t.id && (
                  <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { setConcludingId(t.id); setOdoEnd(''); setActErr(''); }}>⏹ Concluir</button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
