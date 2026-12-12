'use client';
import { useEffect, useRef, useState } from 'react';
import { useFleet, type Trip } from '@/lib/store-local';
import { useSession } from '@/lib/auth';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { haversineKm, trackDistanceKm, type GeoPoint } from '@/lib/geo';
import { notify } from '@/lib/notify';

// Rotas fixas entre depósitos: um toque em INICIAR grava a origem pelo GPS,
// um toque em CONCLUIR grava o destino. Sem digitar endereços.
function nearestDepot(lat: number, lng: number, depots: { id: string; name: string; lat: number; lng: number; radius_m: number }[]): { name: string; lat: number; lng: number } {
  let best: { name: string; lat: number; lng: number } | null = null;
  let bestD = Infinity;
  for (const d of depots) {
    const dist = haversineKm({ lat, lng, at: '' }, { lat: d.lat, lng: d.lng, at: '' }) * 1000;
    if (dist <= d.radius_m && dist < bestD) {
      bestD = dist;
      best = { name: d.name, lat: d.lat, lng: d.lng };
    }
  }
  return best ?? { name: `GPS ${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng };
}

function gpsOnce(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocalização indisponível neste dispositivo.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(`Não foi possível obter a localização: ${err.message}. Autorize o GPS.`)),
      { enableHighAccuracy: true, timeout: 20000 },
    );
  });
}

export default function Tracking() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);

  const isMotorista = session?.role === 'motorista';
  const myId = session?.driverId ?? '';
  const myHorse = s.vehicles.find((v) => v.responsible_driver_id === myId && (v.vehicle_type ?? 'Cavalo') !== 'Carreta');

  // ---- Depósitos ----
  const [depotForm, setDepotForm] = useState({ name: '', radius_m: '300' });
  const [depotPos, setDepotPos] = useState<{ lat: number; lng: number } | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [delDepotId, setDelDepotId] = useState<string | null>(null);

  async function captureDepot() {
    setCapturing(true);
    try {
      setDepotPos(await gpsOnce());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Falha no GPS');
    } finally {
      setCapturing(false);
    }
  }

  // ---- Início rápido ----
  const [qDriver, setQDriver] = useState('');
  const [qDest, setQDest] = useState('');
  const [qTrailer, setQTrailer] = useState('');
  const [busy, setBusy] = useState(false);

  const effDriverId = isMotorista ? myId : qDriver || s.drivers[0]?.id || '';
  const effHorse = s.vehicles.find((v) => v.responsible_driver_id === effDriverId && (v.vehicle_type ?? 'Cavalo') !== 'Carreta');
  const carretas = s.vehicles.filter((v) => (v.vehicle_type ?? '') === 'Carreta');
  const activeTrips = isMotorista
    ? s.trips.filter((t) => t.driver_id === myId && t.status === 'em_andamento')
    : s.trips.filter((t) => t.status === 'em_andamento');

  async function quickStart() {
    setErr('');
    setOk('');
    if (!qDest) { setErr('Escolha o depósito de destino.'); return; }
    if (!effDriverId) { setErr('Escolha o motorista.'); return; }
    const odo = Number(odoStart);
    if (!odo || odo <= 0) { setErr('Informe o hodômetro inicial para iniciar.'); return; }
    setBusy(true);
    try {
      const pos = await gpsOnce();
      const origin = nearestDepot(pos.lat, pos.lng, s.depots);
      const dest = s.depots.find((d) => d.id === qDest);
      s.add('trips', {
        id: crypto.randomUUID(),
        destination: dest?.name ?? qDest,
        purpose: 'Rota fixa entre depósitos',
        vehicle_id: effHorse?.id ?? null,
        trailer_id: qTrailer || null,
        driver_id: effDriverId,
        starts_at: new Date().toISOString(),
        status: 'em_andamento',
        odometer_start: odo,
        budget_limit: 0,
        origin: origin.name,
        origin_lat: pos.lat,
        origin_lng: pos.lng,
        dest_lat: dest?.lat ?? null,
        dest_lng: dest?.lng ?? null,
      });
      notify({ kind: 'trip', title: 'Viagem iniciada: ' + (dest?.name ?? ''), body: 'Origem: ' + origin.name + ' · Hodômetro inicial ' + odo.toLocaleString('pt-BR') + ' km', link: '/tracking' });
      setQDest('');
      setQTrailer('');
      setOk(`Viagem iniciada em ${origin.name}. Boa rota!`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Falha ao iniciar');
    } finally {
      setBusy(false);
    }
  }

  // ---- Conclusão com hodômetro ----
  const [concluding, setConcluding] = useState<string | null>(null);
  const [odoEnd, setOdoEnd] = useState('');
  const [odoStart, setOdoStart] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  async function quickFinish(t: Trip) {
    setErr('');
    setOk('');
    const odo = Number(odoEnd);
    if (t.odometer_start && odo <= t.odometer_start) { setErr('Hodômetro final precisa ser maior que o inicial (' + t.odometer_start.toLocaleString('pt-BR') + ' km).'); return; }
    if (!odo || odo <= 0) { setErr('Informe o hodômetro final.'); return; }
    setBusy(true);
    try {
      const pos = await gpsOnce();
      const dest = nearestDepot(pos.lat, pos.lng, s.depots);
      s.update('trips', t.id, { status: 'concluida', ends_at: new Date().toISOString(), odometer_end: odo, dest_lat: pos.lat, dest_lng: pos.lng });
      if (t.vehicle_id) {
        s.update('vehicles', t.vehicle_id, { odometer_km: odo, status: 'disponivel' });
      }
      notify({ kind: 'trip', title: 'Viagem concluída em ' + dest.name, body: 'Hodômetro final ' + odo.toLocaleString('pt-BR') + ' km', link: '/trips' });
      setConcluding(null);
      setOdoEnd('');
      setOk(`Viagem concluída em ${dest.name}. Hodômetro atualizado.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Falha ao concluir');
    } finally {
      setBusy(false);
    }
  }

  // ---- Trilha GPS (referência auxiliar) ----
  const [trailTrip, setTrailTrip] = useState('');
  const [track, setTrack] = useState<GeoPoint[]>([]);
  const [watching, setWatching] = useState(false);
  const watchId = useRef<number | null>(null);

  const startTrail = () => {
    setErr('');
    if (!trailTrip) { setErr('Selecione a viagem para registrar a trilha.'); return; }
    if (!('geolocation' in navigator)) { setErr('Geolocalização indisponível neste dispositivo.'); return; }
    setTrack([]);
    setWatching(true);
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => setTrack((t) => [...t, { lat: pos.coords.latitude, lng: pos.coords.longitude, at: new Date().toISOString() }]),
      (err) => setErr(`GPS: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
  };
  const stopTrail = () => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    setWatching(false);
  };
  useEffect(() => () => { if (watchId.current != null) navigator.geolocation?.clearWatch(watchId.current); }, []);
  const km = trackDistanceKm(track);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Rastreamento (durante a viagem)</h1>
      {err && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">⚠️ {err}</div>}
      {ok && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">✓ {ok}</div>}

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card space-y-2">
          <div className="font-semibold">▶ Iniciar viagem (rota fixa)</div>
          {!isMotorista && (
            <select className="input" value={qDriver} onChange={(e) => setQDriver(e.target.value)}>
              <option value="">Motorista</option>
              {s.drivers.filter((d) => d.status === 'ativo').map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </select>
          )}
          {isMotorista && myHorse && <div className="text-sm text-slate-300">🚛 Seu cavalo: <b className="font-mono">{myHorse.plate}</b></div>}
          <select className="input" value={qDest} onChange={(e) => setQDest(e.target.value)}>
            <option value="">Depósito de destino</option>
            {s.depots.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="input" value={qTrailer} onChange={(e) => setQTrailer(e.target.value)}>
            <option value="">Carreta (varia por viagem)</option>
            {carretas.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.model}</option>)}
          </select>
          <input className="input" placeholder="Hodômetro inicial (obrigatório)" inputMode="numeric" value={odoStart} onChange={(e) => setOdoStart(e.target.value)} />
          <input className="input" placeholder="Hodômetro inicial (obrigatório)" inputMode="numeric" value={odoStart} onChange={(e) => setOdoStart(e.target.value)} />
          <button className="btn-primary w-full" disabled={busy} onClick={quickStart}>
            {busy ? 'Localizando…' : '▶ Iniciar — origem pelo GPS'}
          </button>
          <p className="text-xs text-slate-400">A origem é detectada automaticamente (depósito mais próximo ou coordenada atual).</p>
        </div>

        <div className="card">
          <div className="mb-2 font-semibold">⏹ Viagens em andamento ({activeTrips.length})</div>
          {activeTrips.length === 0 && <div className="text-sm text-slate-500">Nenhuma viagem em andamento{isMotorista ? ' para você' : ''}.</div>}
          <ul className="space-y-2">
            {activeTrips.map((t) => (
              <li key={t.id} className="rounded-xl bg-white/[0.03] p-2 text-sm">
                <div><b>{t.origin ?? '—'} → {t.destination}</b></div>
                <div className="text-xs text-slate-400">{s.vehicles.find((v) => v.id === t.vehicle_id)?.plate ?? ''} · {s.drivers.find((d) => d.id === t.driver_id)?.full_name ?? ''}</div>
                {concluding === t.id ? (
                  <div className="mt-2 flex gap-2">
                    <input className="input" placeholder="Hodômetro final" inputMode="numeric" value={odoEnd} onChange={(e) => setOdoEnd(e.target.value)} />
                    <button className="btn-primary px-3" disabled={busy} onClick={() => quickFinish(t)}>Confirmar</button>
                    <button className="btn-ghost px-3" onClick={() => { setConcluding(null); setOdoEnd(''); }}>✕</button>
                  </div>
                ) : (
                  <button className="btn-ghost mt-2 px-3 py-1.5 text-xs" onClick={() => setConcluding(t.id)}>⏹ Concluir — destino pelo GPS</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card space-y-2">
        <div className="font-semibold">📍 Trilha GPS (referência auxiliar)</div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select className="input flex-1" value={trailTrip} onChange={(e) => setTrailTrip(e.target.value)}>
            <option value="">Selecione a viagem</option>
            {activeTrips.map((t) => <option key={t.id} value={t.id}>{t.origin ?? ''} → {t.destination}</option>)}
          </select>
          {!watching ? <button className="btn-primary" onClick={startTrail}>● Gravar trilha</button>
            : <button className="btn-ghost" onClick={stopTrail}>⏹ Parar trilha</button>}
        </div>
        <p className="text-xs text-slate-400">O GPS é referência auxiliar. A distância oficial usa o hodômetro confirmado. Sem rastreio contínuo fora de viagem.</p>
        <div className="text-sm">Pontos: <b>{track.length}</b> · Distância GPS: <b>{km.toFixed(2)} km</b></div>
        <div className="max-h-48 overflow-auto rounded-xl bg-black/30 p-2 font-mono text-xs">
          {track.slice(-20).map((p, i) => <div key={i}>{p.at} — {p.lat.toFixed(5)}, {p.lng.toFixed(5)}</div>)}
          {!track.length && <span className="text-slate-500">Nenhum ponto ainda.</span>}
        </div>
      </div>

      {!isMotorista && (
        <div className="card space-y-2">
          <div className="font-semibold">🏭 Depósitos da empresa (origens/destinos fixos)</div>
          <div className="grid gap-2 md:grid-cols-4">
            <input className="input md:col-span-2" placeholder="Nome (ex.: CD São Paulo)" value={depotForm.name} onChange={(e) => setDepotForm({ ...depotForm, name: e.target.value })} />
            <input className="input" placeholder="Raio (m)" inputMode="numeric" value={depotForm.radius_m} onChange={(e) => setDepotForm({ ...depotForm, radius_m: e.target.value })} />
            <button className="btn-ghost" disabled={capturing} onClick={captureDepot}>{capturing ? 'Localizando…' : depotPos ? `📍 ${depotPos.lat.toFixed(4)}, ${depotPos.lng.toFixed(4)}` : '📍 Usar minha localização'}</button>
          </div>
          <button
            className="btn-primary"
            onClick={() => {
              if (!depotForm.name || !depotPos) { setErr('Informe o nome e capture a localização.'); return; }
              s.add('depots', { id: crypto.randomUUID(), name: depotForm.name, lat: depotPos.lat, lng: depotPos.lng, radius_m: Number(depotForm.radius_m) || 300 });
              setDepotForm({ name: '', radius_m: '300' });
              setDepotPos(null);
            }}
          >
            Salvar depósito
          </button>
          <ul className="space-y-1 text-sm">
            {s.depots.map((d) => (
              <li key={d.id} className="flex items-center gap-2 rounded-xl bg-white/[0.03] p-2">
                <span className="flex-1">🏭 <b>{d.name}</b> · {d.lat.toFixed(4)}, {d.lng.toFixed(4)} · raio {d.radius_m}m</span>
                <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setDelDepotId(d.id)}>🗑</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ConfirmDelete
        open={delDepotId !== null}
        itemName={delDepotId ? `o depósito ${s.depots.find((d) => d.id === delDepotId)?.name ?? ''}` : 'este depósito'}
        onCancel={() => setDelDepotId(null)}
        onConfirm={() => {
          if (delDepotId) s.remove('depots', delDepotId);
          setDelDepotId(null);
        }}
      />
    </div>
  );
}
