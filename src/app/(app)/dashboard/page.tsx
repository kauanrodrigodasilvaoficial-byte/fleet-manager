'use client';
import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSession } from '@/lib/auth';

function money(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function Dashboard() {
  const s = useFleet();
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);

  const isMotorista = session?.role === 'motorista';
  const myVehId = isMotorista ? (s.vehicles.find((v) => v.responsible_driver_id === session?.driverId)?.id ?? '') : '';

  // Motorista enxerga apenas os números do próprio cavalo/viagens.
  const stats = useMemo(() => {
    const vehicles = isMotorista ? s.vehicles.filter((v) => v.id === myVehId) : s.vehicles;
    const trips = isMotorista && session?.driverId ? s.trips.filter((t) => t.driver_id === session.driverId) : s.trips;
    const tripIds = new Set(trips.map((t) => t.id));
    const fuel = s.fuelings.filter((f) => (isMotorista ? f.vehicle_id === myVehId : true));
    const maint = s.maintenances.filter((m) => (isMotorista ? m.vehicle_id === myVehId : true));
    const expenses = s.expenses.filter((e) => (isMotorista ? (e.trip_id ? tripIds.has(e.trip_id) : false) : true));
    const fines = s.fines.filter((f) => (isMotorista ? (f.vehicle_id === myVehId || f.driver_id === session?.driverId) : f.status === 'pendente'));
    const total = vehicles.length;
    const emViagem = vehicles.filter((v) => v.status === 'em_viagem').length;
    const disponiveis = vehicles.filter((v) => v.status === 'disponivel').length;
    const manut = vehicles.filter((v) => v.status === 'em_manutencao').length;
    const tripsWaiting = trips.filter((t) => t.status === 'aguardando_aprovacao' || t.status === 'solicitada').length;
    const tripsActive = trips.filter((t) => t.status === 'em_andamento').length;
    const fuelV = fuel.reduce((a, b) => a + b.total_value, 0);
    const maintV = maint.reduce((a, b) => a + b.total_value, 0);
    const expV = expenses.reduce((a, b) => a + b.amount, 0);
    const finesV = fines.reduce((a, b) => a + b.amount, 0);
    return { total, tripsTotal: trips.length, emViagem, disponiveis, manut, tripsWaiting, tripsActive, fuelV, maintV, expV, finesV, totalCost: fuelV + maintV + expV, finesCount: fines.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, isMotorista, myVehId]);

  const cards: { label: string; value: string; sub?: string; href: string }[] = [
    { label: 'Veículos', value: String(stats.total), sub: isMotorista ? 'Seu cavalo' : `${stats.disponiveis} disponíveis · ${stats.emViagem} em viagem · ${stats.manut} em manutenção`, href: '/vehicles' },
    { label: 'Viagens', value: String(stats.tripsTotal), sub: `${stats.tripsActive} em andamento · ${stats.tripsWaiting} aguardando aprovação`, href: '/trips' },
    { label: 'Custo total', value: money(stats.totalCost), sub: `Combustível ${money(stats.fuelV)} · Manutenção ${money(stats.maintV)}`, href: isMotorista ? '/driver' : '/finance' },
    { label: 'Multas pendentes', value: money(stats.finesV), sub: `${stats.finesCount} pendente(s)`, href: '/fines' },
  ];

  const myDrivers = isMotorista && session?.driverId ? s.drivers.filter((d) => d.id === session.driverId) : s.drivers;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-400">Toque em um cartão ou alerta para ir direto. {isMotorista ? 'Visão do seu cavalo.' : 'Operação + financeiro + alertas.'}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="card transition hover:ring-1 hover:ring-brand-500/50 active:scale-[0.99]">
            <div className="text-xs uppercase tracking-wider text-slate-400">{c.label} →</div>
            <div className="mt-1 text-2xl font-bold">{c.value}</div>
            {c.sub && <div className="mt-1 text-xs text-slate-400">{c.sub}</div>}
          </Link>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card">
          <div className="mb-2 font-semibold">Alertas</div>
          <ul className="space-y-2 text-sm">
            {s.tires.filter((t) => t.wear_pct >= 70 && (!isMotorista || t.vehicle_id === myVehId)).map((t) => (
              <li key={t.id}><Link className="underline decoration-dotted underline-offset-2" href="/tires">🛞 Pneu {t.code} com {t.wear_pct}% de desgaste — programar substituição.</Link></li>
            ))}
            {!isMotorista && s.docs.filter((d) => d.expires_at).map((d) => (
              <li key={d.id}><Link className="underline decoration-dotted underline-offset-2" href="/documents">📄 {d.title} vence em {d.expires_at}.</Link></li>
            ))}
            {myDrivers.filter((d) => d.cnh_expires_at && d.cnh_expires_at < '2026-03-01').map((d) => (
              <li key={d.id}><Link className="underline decoration-dotted underline-offset-2" href="/drivers">🪪 CNH de {d.full_name} vence em {d.cnh_expires_at}.</Link></li>
            ))}
            {s.trips.filter((t) => t.status === 'aguardando_aprovacao' && (!isMotorista || t.driver_id === session?.driverId)).map((t) => (
              <li key={t.id}><Link className="underline decoration-dotted underline-offset-2" href="/trips">🗺️ Viagem para {t.destination} aguardando aprovação.</Link></li>
            ))}
            {!s.tires.some((t) => t.wear_pct >= 70) && <li className="text-slate-400">Sem alertas críticos.</li>}
          </ul>
        </div>
        <div className="card">
          <div className="mb-2 font-semibold">Atividades recentes</div>
          <ul className="space-y-1 text-sm text-slate-300">
            {(isMotorista && session?.driverId ? s.trips.filter((t) => t.driver_id === session.driverId) : s.trips).slice(0, 5).map((t) => (
              <li key={t.id}><Link className="underline decoration-dotted underline-offset-2" href="/trips">Viagem {t.destination}</Link> — <span className="badge bg-white/10">{t.status}</span></li>
            ))}
            {s.fuelings.filter((f) => !isMotorista || f.vehicle_id === myVehId).slice(0, 3).map((f) => (
              <li key={f.id}><Link className="underline decoration-dotted underline-offset-2" href="/fuel">⛽ {f.liters} L · {money(f.total_value)} · {f.station}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="card">
        <div className="mb-2 font-semibold">Mapa operacional (base OSM — trajetos durante viagens)</div>
        <p className="text-sm text-slate-400">
          O rastreamento GPS ocorre somente durante viagens, com autorização do motorista. Distância oficial = hodômetro.
          Ver módulo <Link className="underline" href="/tracking">Rastreamento</Link>.
        </p>
      </div>
    </div>
  );
}
