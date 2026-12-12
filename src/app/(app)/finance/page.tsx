'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { getCompany } from '@/lib/company';
import { BRL, downloadCsv, downloadPdf, downloadXlsx } from '@/lib/exports';

// Visão de gastos para o financeiro: consolidado por categoria, fila de
// aprovações, custos por veículo/motorista e exportação. Motorista não tem
// acesso (guarda de rota + sem item no menu).
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export default function Finance() {
  const s = useFleet();
  useEffect(() => s.hydrate(), [s]);
  const [days, setDays] = useState(30);
  const cutoff = useMemo(() => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10), [days]);

  const fuel = s.fuelings.filter((f) => f.fueled_at.slice(0, 10) >= cutoff);
  const maint = s.maintenances.filter((m) => m.serviced_at >= cutoff);
  const exp = s.expenses.filter((e) => e.spent_at >= cutoff);

  const diesel = fuel.filter((f) => (f.fuel_type ?? 'Diesel S10') !== 'Arla 32').reduce((a, b) => a + b.total_value, 0);
  const arla = fuel.filter((f) => (f.fuel_type ?? '') === 'Arla 32').reduce((a, b) => a + b.total_value, 0);
  const maintV = maint.reduce((a, b) => a + b.total_value, 0);
  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of exp) m.set(e.category, (m.get(e.category) ?? 0) + e.amount);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [exp]);
  const expV = byCat.reduce((a, [, v]) => a + v, 0);
  const pendingFines = s.fines.filter((f) => f.status === 'pendente').reduce((a, b) => a + b.amount, 0);
  const total = diesel + arla + maintV + expV;

  const queue = s.expenses.filter((e) => e.status === 'pendente' || e.status === 'correcao_solicitada');
  const flagged = s.fuelings.filter((f) => f.flag_reason);

  const byVehicle = s.vehicles.map((v) => {
    const f = s.fuelings.filter((x) => x.vehicle_id === v.id && x.fueled_at.slice(0, 10) >= cutoff).reduce((a, b) => a + b.total_value, 0);
    const mnt = s.maintenances.filter((x) => x.vehicle_id === v.id && x.serviced_at >= cutoff).reduce((a, b) => a + b.total_value, 0);
    const ex = s.expenses.filter((e) => s.trips.find((t) => t.id === e.trip_id)?.vehicle_id === v.id && e.spent_at >= cutoff).reduce((a, b) => a + b.amount, 0);
    return { plate: v.plate, model: `${v.brand} ${v.model}`, total: f + mnt + ex, km: v.odometer_km };
  }).sort((a, b) => b.total - a.total);

  const byDriver = s.drivers.map((d) => {
    const vehIds = new Set(s.vehicles.filter((v) => v.responsible_driver_id === d.id).map((v) => v.id));
    const f = s.fuelings.filter((x) => vehIds.has(x.vehicle_id) && x.fueled_at.slice(0, 10) >= cutoff).reduce((a, b) => a + b.total_value, 0);
    const ex = s.expenses.filter((e) => { const t = s.trips.find((t) => t.id === e.trip_id); return t?.driver_id === d.id && e.spent_at >= cutoff; }).reduce((a, b) => a + b.amount, 0);
    return { name: d.full_name, total: f + ex };
  }).sort((a, b) => b.total - a.total);

  function exportExcel() {
    downloadXlsx(`financeiro-${days}d-${new Date().toISOString().slice(0, 10)}`, [
      { name: 'Resumo', rows: [{ Diesel: diesel, 'Arla 32': arla, Manutenção: maintV, 'Despesas viagem': expV, 'Multas pendentes': pendingFines, TOTAL: total }, ...byCat.map(([c, v]) => ({ categoria: c, valor: v }))] },
      { name: 'Por veículo', rows: byVehicle.map((r) => ({ Placa: r.plate, Modelo: r.model, Total: r.total, 'R$/km': r.km ? Number((r.total / r.km).toFixed(3)) : 0 })) },
      { name: 'Por motorista', rows: byDriver.map((r) => ({ Motorista: r.name, Total: r.total })) },
      { name: 'Fila aprovação', rows: queue.map((e) => { const t = s.trips.find((t) => t.id === e.trip_id); return { Data: e.spent_at, Destino: t?.destination ?? '', Categoria: e.category, Descrição: e.description ?? '', Valor: e.amount, Status: e.status, Comprovante: e.photo_data ? 'anexado' : '—' }; }) },
    ]);
  }

  function exportPdf() {
    const company = getCompany();
    downloadPdf({
      fileName: `financeiro-${days}d-${new Date().toISOString().slice(0, 10)}`,
      title: `Fleet Manager — Financeiro (${company.name})`,
      meta: [`${company.name}${company.cnpj ? ` · CNPJ ${company.cnpj}` : ''}`, `Período: últimos ${days} dias · Gerado em ${new Date().toLocaleString('pt-BR')}`],
      head: ['Placa', 'Modelo', 'Total', 'R$/km'],
      body: byVehicle.map((r) => [r.plate, r.model, BRL(r.total), r.km ? (r.total / r.km).toFixed(3) : '—']),
      foot: ['TOTAL', '', BRL(byVehicle.reduce((a, b) => a + b.total, 0)), ''],
    });
  }

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      `FINANCEIRO — últimos ${days} dias (gerado ${new Date().toLocaleString('pt-BR')})`, '',
      'CATEGORIA;VALOR',
      ['Diesel', diesel], ['Arla 32', arla], ['Manutenção', maintV],
      ...byCat.map(([c, v]) => [c, v] as [string, number]),
      ['Multas pendentes (estoque)', pendingFines],
      ['TOTAL', total], '',
      'CUSTO POR VEÍCULO;MODELO;TOTAL;R$/KM',
      ...byVehicle.map((r) => [`${r.plate}`, r.model, r.total, r.km ? r.total / r.km : 0]),
      '', 'CUSTO POR MOTORISTA;TOTAL',
      ...byDriver.map((r) => [r.name, r.total]),
    ];
    download(`financeiro-${days}d.csv`, '﻿' + lines.map((l) => (Array.isArray(l) ? l.map(esc).join(';') : l)).join('\n'), 'text/csv;charset=utf-8');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold">Financeiro — gastos</h1>
        <span className="flex-1" />
        {[30, 90, 365].map((d) => (
          <button key={d} onClick={() => setDays(d)} className={days === d ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-ghost px-3 py-1.5 text-xs'}>{d}d</button>
        ))}
        <button className="btn-primary px-3 py-1.5 text-xs" onClick={exportExcel}>⬇ Excel</button>
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={exportPdf}>⬇ PDF</button>
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={exportCsv}>⬇ CSV</button>
      </div>

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { l: 'Diesel', v: diesel, href: '/fuel' },
          { l: 'Arla 32', v: arla, href: '/fuel' },
          { l: 'Manutenção', v: maintV, href: '/maintenance' },
          { l: 'Despesas viagem', v: expV, href: '/expenses' },
          { l: 'Multas pendentes', v: pendingFines, href: '/fines' },
          { l: 'TOTAL', v: total, href: '/reports' },
        ].map((c) => (
          <Link key={c.l} href={c.href} className="card transition hover:ring-1 hover:ring-brand-500/50">
            <div className="text-xs uppercase tracking-wider text-slate-400">{c.l} →</div>
            <div className="mt-1 text-xl font-bold">{money(c.v)}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card">
          <div className="mb-2 font-semibold">Fila de aprovação ({queue.length})</div>
          {queue.length === 0 && <div className="text-sm text-slate-500">Nada pendente. 🎉</div>}
          <ul className="space-y-2">
            {queue.map((e) => {
              const trip = s.trips.find((t) => t.id === e.trip_id);
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.03] p-2 text-sm">
                  <span className="flex-1"><b>{money(e.amount)}</b> · {e.category} · {trip?.destination ?? 'sem viagem'} · {e.spent_at}</span>
                  {e.photo_data && <a href={e.photo_data} target="_blank" rel="noreferrer"><img src={e.photo_data} alt="Comprovante" className="h-10 w-10 rounded-lg object-cover" /></a>}
                  <span className="badge bg-white/10">{e.status}</span>
                  <button className="btn-primary px-2 py-1 text-xs" onClick={() => s.update('expenses', e.id, { status: 'aprovada' })}>Aprovar</button>
                  <button className="btn-ghost px-2 py-1 text-xs" onClick={() => s.update('expenses', e.id, { status: 'correcao_solicitada' })}>Pedir correção</button>
                  <button className="btn-ghost px-2 py-1 text-xs" onClick={() => s.update('expenses', e.id, { status: 'rejeitada' })}>Rejeitar</button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card">
          <div className="mb-2 font-semibold">Abastecimentos sinalizados ({flagged.length})</div>
          {flagged.length === 0 && <div className="text-sm text-slate-500">Nenhum sinalizado.</div>}
          <ul className="space-y-1 text-sm">
            {flagged.map((f) => (
              <li key={f.id}>⛽ <Link className="underline decoration-dotted underline-offset-2" href="/fuel">{s.vehicles.find((v) => v.id === f.vehicle_id)?.plate} · {money(f.total_value)}</Link> — <span className="text-amber-300">{f.flag_reason}</span></li>
            ))}
          </ul>
          <div className="mb-2 mt-4 font-semibold">Por categoria</div>
          <ul className="space-y-1 text-sm">
            {byCat.map(([c, v]) => <li key={c}>{c}: <b>{money(v)}</b></li>)}
            {!byCat.length && <li className="text-slate-500">Sem despesas no período.</li>}
          </ul>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card overflow-x-auto">
          <div className="mb-2 font-semibold">Custo por veículo</div>
          <table className="table">
            <thead><tr><th>Placa</th><th>Total</th><th>R$/km</th></tr></thead>
            <tbody>
              {byVehicle.map((r) => (
                <tr key={r.plate}><td className="font-mono">{r.plate}</td><td>{money(r.total)}</td><td>{r.km ? (r.total / r.km).toFixed(3) : '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card overflow-x-auto">
          <div className="mb-2 font-semibold">Custo por motorista</div>
          <table className="table">
            <thead><tr><th>Motorista</th><th>Total</th></tr></thead>
            <tbody>
              {byDriver.map((r) => (
                <tr key={r.name}><td>{r.name}</td><td>{money(r.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
