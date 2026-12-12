'use client';
import { useEffect, useMemo, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { usePrefill } from '@/lib/use-prefill';
import { useSyncStore } from '@/lib/sync';
import { useSession } from '@/lib/auth';
import { getCompany } from '@/lib/company';
import { BRL, downloadPdf, downloadXlsx } from '@/lib/exports';
import { hasSchedulingConflict } from '@/lib/business';
import { notify } from '@/lib/notify';

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export default function Trips() {
  const s = useFleet();
  const save = useSyncStore((x) => x.save);
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ destination: '', purpose: '', vehicle_id: '', trailer_id: '', driver_id: '', starts_at: '', budget_limit: '0' });
  const [filter, setFilter] = useState('todas');
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const prefilled = usePrefill('trips', (d) => setForm((f) => ({ ...f, ...d })));

  const isMotorista = session?.role === 'motorista';
  // Motorista observa e solicita apenas as próprias viagens; não altera as demais.
  const visible = useMemo(
    () => (isMotorista && session?.driverId ? s.trips.filter((t) => t.driver_id === session.driverId) : s.trips),
    [s.trips, isMotorista, session?.driverId],
  );
  const list = useMemo(() => (filter === 'todas' ? visible : visible.filter((t) => t.status === filter)), [visible, filter]);

  const fixedDriverId = s.vehicles.find((v) => v.id === form.vehicle_id)?.responsible_driver_id ?? null;
  const fixedDriverName = s.drivers.find((d) => d.id === fixedDriverId)?.full_name ?? '';
  const carretas = s.vehicles.filter((v) => (v.vehicle_type ?? '') === 'Carreta');
  const myHorseId = isMotorista && session?.driverId ? (s.vehicles.find((v) => v.responsible_driver_id === session.driverId)?.id ?? '') : '';

  // Motorista já abre com o próprio cavalo (e ele mesmo) pré-selecionados.
  useEffect(() => {
    if (isMotorista && myHorseId && !form.vehicle_id) {
      setForm((f) => ({ ...f, vehicle_id: myHorseId, driver_id: session?.driverId ?? f.driver_id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myHorseId, isMotorista]);

  // Planilha da viagem selecionada: tudo vinculado (diesel, Arla, despesas + fotos).
  const sheet = s.trips.find((t) => t.id === sheetId) ?? null;
  const sheetFuel = sheet ? s.fuelings.filter((f) => f.trip_id === sheet.id).sort((a, b) => a.fueled_at.localeCompare(b.fueled_at)) : [];
  const sheetExp = sheet ? s.expenses.filter((e) => e.trip_id === sheet.id) : [];
  const sheetDiesel = sheetFuel.filter((f) => (f.fuel_type ?? 'Diesel S10') !== 'Arla 32').reduce((a, b) => a + b.total_value, 0);
  const sheetArla = sheetFuel.filter((f) => (f.fuel_type ?? '') === 'Arla 32').reduce((a, b) => a + b.total_value, 0);
  const sheetExpTotal = sheetExp.reduce((a, b) => a + b.amount, 0);
  const sheetTotal = sheetDiesel + sheetArla + sheetExpTotal;
  const sheetKm = sheet && sheet.odometer_end != null && sheet.odometer_start != null && sheet.odometer_end > sheet.odometer_start ? sheet.odometer_end - sheet.odometer_start : null;
  const sheetCostKm = sheetKm != null && sheetKm > 0 ? sheetTotal / sheetKm : null;
  const sheetPhotos = [...sheetFuel.map((f) => f.photo_data), ...sheetExp.map((e) => e.photo_data)].filter((p): p is string => Boolean(p));

  function pickVehicle(vid: string) {
    const fx = s.vehicles.find((v) => v.id === vid)?.responsible_driver_id ?? '';
    // Se o cavalo tem motorista fixo e nenhum foi escolhido, aplica automaticamente.
    setForm((f) => ({ ...f, vehicle_id: vid, driver_id: f.driver_id || fx }));
  }

  async function create() {
    setErr('');
    setOk('');
    if (!form.destination || !form.starts_at) { setErr('Informe destino e início.'); return; }
    if (Number.isNaN(new Date(form.starts_at).getTime())) { setErr('Data/hora de início inválida.'); return; }
    if (busy) return;
    setBusy(true);
    try {
      const conflict = hasSchedulingConflict(
        { vehicle_id: form.vehicle_id || null, trailer_id: form.trailer_id || null, driver_id: form.driver_id || null, starts_at: form.starts_at, ends_at: null },
        s.trips.map((t) => ({ vehicle_id: t.vehicle_id, trailer_id: t.trailer_id, driver_id: t.driver_id, starts_at: t.starts_at, ends_at: t.ends_at, status: t.status })),
      );
      if (conflict) { setErr(`Conflito: ${conflict}`); return; }
      const row = {
        id: crypto.randomUUID(), destination: form.destination, purpose: form.purpose,
        vehicle_id: form.vehicle_id || null, trailer_id: form.trailer_id || null,
        driver_id: form.driver_id || (isMotorista ? session?.driverId ?? null : null),
        starts_at: new Date(form.starts_at).toISOString(), status: 'aguardando_aprovacao', budget_limit: Number(form.budget_limit) || 0,
      };
      s.add('trips', row);
      notify({ kind: 'trip', title: 'Nova viagem: ' + row.destination, body: 'Aguardando aprovação', link: '/trips' });
      await save('trips', { ...row, company_id: 'local' });
      setForm({ destination: '', purpose: '', vehicle_id: '', trailer_id: '', driver_id: '', starts_at: '', budget_limit: '0' });
      setOk(isMotorista ? 'Viagem solicitada! Acompanhe a aprovação em Meu Painel.' : 'Viagem salva e enviada para o fluxo.');
    } finally {
      setBusy(false);
    }
  }

  function exportSheetCsv() {
    if (!sheet) return;
    const veh = s.vehicles.find((v) => v.id === sheet.vehicle_id);
    const tra = s.vehicles.find((v) => v.id === sheet.trailer_id);
    const drv = s.drivers.find((d) => d.id === sheet.driver_id);
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      'PLANILHA DA VIAGEM — VIGOR',
      `Destino;${sheet.destination}`,
      `Origem;${sheet.origin ?? '—'}`,
      `Cavalo;${veh ? `${veh.plate} ${veh.brand} ${veh.model}` : '—'}`,
      `Carreta;${tra ? `${tra.plate} ${tra.brand} ${tra.model}` : '—'}`,
      `Motorista;${drv?.full_name ?? '—'}`,
      `Início;${new Date(sheet.starts_at).toLocaleString('pt-BR')}`,
      `Status;${sheet.status}`,
      `Orçamento;${sheet.budget_limit}`,
      '',
      'ABASTECIMENTOS;Data;Veículo;Tipo;Litros;Valor;Comprovante',
      ...sheetFuel.map((f) => ['ABASTECIMENTO', new Date(f.fueled_at).toLocaleString('pt-BR'), veh?.plate ?? '', f.fuel_type ?? '', f.liters, f.total_value, f.photo_data ? 'anexado' : '—'].map(esc).join(';')),
      'DESPESAS;Data;Categoria;Descrição;Valor;Comprovante',
      ...sheetExp.map((e) => ['DESPESA', e.spent_at, e.category, e.description ?? '', e.amount, e.photo_data ? 'anexado' : '—'].map(esc).join(';')),
      '',
      `TOTAL DIESEL;${sheetDiesel}`,
      `TOTAL ARLA;${sheetArla}`,
      `TOTAL DESPESAS;${sheetExpTotal}`,
      `DISTANCIA KM;${sheetKm ?? 0}`,
      `R$/KM;${sheetCostKm != null ? sheetCostKm.toFixed(3) : '0'}`,
      `TOTAL GERAL;${sheetTotal}`,
    ];
    download(`planilha-viagem-${sheet.destination.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40)}.csv`, '﻿' + lines.join('\n'), 'text/csv;charset=utf-8');
  }

  function sheetRows() {
    const veh = s.vehicles.find((v) => v.id === sheet?.vehicle_id);
    const tra = s.vehicles.find((v) => v.id === sheet?.trailer_id);
    const drv = s.drivers.find((d) => d.id === sheet?.driver_id);
    return { veh, tra, drv };
  }

  function exportSheetXlsx() {
    if (!sheet) return;
    const { veh, tra, drv } = sheetRows();
    downloadXlsx(`planilha-viagem-${sheet.destination.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40)}`, [
      {
        name: 'Planilha',
        rows: [
          { Item: 'Destino', Valor: sheet.destination },
          { Item: 'Origem', Valor: sheet.origin ?? '—' },
          { Item: 'Cavalo', Valor: veh ? `${veh.plate} ${veh.brand} ${veh.model}` : '—' },
          { Item: 'Carreta', Valor: tra ? `${tra.plate} ${tra.brand} ${tra.model}` : '—' },
          { Item: 'Motorista', Valor: drv?.full_name ?? '—' },
          { Item: 'Status', Valor: sheet.status },
          { Item: 'Orçamento', Valor: sheet.budget_limit },
          { Item: 'Total gasto', Valor: sheetTotal },
          { Item: 'Distância (km)', Valor: sheetKm ?? 0 },
          { Item: 'R$/km', Valor: sheetCostKm ?? 0 },
          { Item: 'Saldo', Valor: sheet.budget_limit - sheetTotal },
        ],
      },
      {
        name: 'Lançamentos',
        rows: [
          ...sheetFuel.map((f) => ({ Tipo: f.fuel_type ?? '', Data: new Date(f.fueled_at).toLocaleString('pt-BR'), Detalhe: `${f.liters} L · ${f.station ?? ''} · hodômetro ${f.odometer_km.toLocaleString('pt-BR')}`, Valor: f.total_value, Comprovante: f.photo_data ? 'anexado' : '—' })),
          ...sheetExp.map((e) => ({ Tipo: e.category, Data: e.spent_at, Detalhe: `${e.description ?? ''} (${e.status})`, Valor: e.amount, Comprovante: e.photo_data ? 'anexado' : '—' })),
        ],
      },
    ]);
  }

  function exportSheetPdf() {
    if (!sheet) return;
    const { veh, tra, drv } = sheetRows();
    const company = getCompany();
    downloadPdf({
      fileName: `planilha-viagem-${sheet.destination.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40)}`,
      title: `Planilha da viagem — ${sheet.destination} (${company.name})`,
      meta: [
        `${sheet.origin ? `De ${sheet.origin} · ` : ''}Cavalo ${veh?.plate ?? '—'} · Carreta ${tra?.plate ?? '—'} · ${drv?.full_name ?? '—'}`,
        `Orçamento ${BRL(sheet.budget_limit)} · Gasto ${BRL(sheetTotal)} · Saldo ${BRL(sheet.budget_limit - sheetTotal)} · Gerado em ${new Date().toLocaleString('pt-BR')}`,
      ],
      head: ['Tipo', 'Data', 'Detalhe', 'Valor'],
      body: [
        ...sheetFuel.map((f) => [f.fuel_type ?? '', new Date(f.fueled_at).toLocaleString('pt-BR'), `${f.liters} L · ${f.station ?? ''}`, BRL(f.total_value)] as (string | number)[]),
        ...sheetExp.map((e) => [e.category, e.spent_at, `${e.description ?? ''} (${e.status})`, BRL(e.amount)] as (string | number)[]),
      ],
      foot: ['TOTAL', '', '', BRL(sheetTotal)],
    });
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Viagens</h1>
      {err && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">⚠️ {err}</div>}
      {ok && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">✓ {ok}</div>}

      {sheet && (
        <div id="trip-sheet" className="card">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold">📋 Planilha: {sheet.origin ? `${sheet.origin} → ` : ''}{sheet.destination}</span>
            <span className="badge bg-white/10">{sheet.status}</span>
            <span className="flex-1" />
            <div className="mt-3 flex flex-wrap gap-2 no-print">
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={exportSheetCsv}>⬇ CSV</button>
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={exportSheetXlsx}>⬇ Excel</button>
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={exportSheetPdf}>⬇ PDF</button>
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => window.print()}>🖨 Imprimir</button>
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setSheetId(null)}>✕ Fechar</button>
          </div>
          </div>
          <div className="grid gap-2 text-sm md:grid-cols-4">
            <div>🚛 <b>{s.vehicles.find((v) => v.id === sheet.vehicle_id)?.plate ?? '—'}</b></div>
            <div>🚚 Carreta: <b>{s.vehicles.find((v) => v.id === sheet.trailer_id)?.plate ?? '—'}</b></div>
            <div>🧑‍✈️ {s.drivers.find((d) => d.id === sheet.driver_id)?.full_name ?? '—'}</div>
            <div>💰 Orçamento: <b>{money(sheet.budget_limit)}</b> · Gasto: <b>{money(sheetTotal)}</b> · Saldo: <b className={sheetTotal > sheet.budget_limit && sheet.budget_limit > 0 ? 'text-red-300' : 'text-emerald-300'}>{money(sheet.budget_limit - sheetTotal)}</b></div>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Tipo</th><th>Data</th><th>Detalhe</th><th>Valor</th><th>Comprovante</th></tr></thead>
              <tbody>
                {sheetFuel.map((f) => (
                  <tr key={f.id}>
                    <td><span className="badge bg-white/10">{f.fuel_type ?? ''}</span></td>
                    <td>{new Date(f.fueled_at).toLocaleString('pt-BR')}</td>
                    <td>{f.liters} L · {f.station ?? ''} · hodômetro {f.odometer_km.toLocaleString('pt-BR')}</td>
                    <td>{money(f.total_value)}</td>
                    <td>{f.photo_data ? <a href={f.photo_data} target="_blank" rel="noreferrer"><img src={f.photo_data} alt="Comprovante" className="h-10 w-14 rounded-lg object-cover" /></a> : '—'}</td>
                  </tr>
                ))}
                {sheetExp.map((e) => (
                  <tr key={e.id}>
                    <td><span className="badge bg-white/10">{e.category}</span></td>
                    <td>{e.spent_at}</td>
                    <td>{e.description ?? ''} — <span className="badge bg-white/10">{e.status}</span></td>
                    <td>{money(e.amount)}</td>
                    <td>{e.photo_data ? <a href={e.photo_data} target="_blank" rel="noreferrer"><img src={e.photo_data} alt="Comprovante" className="h-10 w-14 rounded-lg object-cover" /></a> : '—'}</td>
                  </tr>
                ))}
                {!sheetFuel.length && !sheetExp.length && (
                  <tr><td colSpan={5} className="text-center text-slate-500">Nada lançado ainda — motorista registra em Combustível e Despesas vinculando a esta viagem.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-sm">⛽ Diesel {money(sheetDiesel)} · 🧪 Arla {money(sheetArla)} · 💸 Despesas {money(sheetExpTotal)} · <b>Total {money(sheetTotal)}</b></div>
          {sheetKm != null && (
            <div className="mt-2 text-sm">Distância percorrida: <b>{sheetKm.toLocaleString('pt-BR')} km</b> · Custo/km: <b>{sheetCostKm != null ? 'R$ ' + sheetCostKm.toFixed(3).replace('.', ',') : '—'}</b> <span className="text-slate-400">(margem p/ óleo, pneus e revisões)</span></div>
          )}
          {sheetPhotos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {sheetPhotos.map((p, i) => (
                <a key={i} href={p} target="_blank" rel="noreferrer"><img src={p} alt={`Comprovante ${i + 1}`} className="h-16 w-16 rounded-xl object-cover" /></a>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card no-print">
        <div className="mb-2 font-semibold">Solicitar / agendar viagem (cavalo fixo + carreta da viagem)</div>
        {prefilled && <div className="mb-2 rounded-xl bg-brand-600/15 p-2 text-sm">✨ Pré-preenchido pela Facilidade — confira e salve.</div>}
        <div className="grid gap-2 md:grid-cols-3">
          <input className="input" placeholder="Destino" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
          <input className="input" placeholder="Motivo" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          <input className="input" type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
          <select className="input" value={form.vehicle_id} onChange={(e) => pickVehicle(e.target.value)}>
            <option value="">Cavalo</option>
            {s.vehicles.filter((v) => (v.vehicle_type ?? 'Cavalo') !== 'Carreta').map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.model}</option>)}
          </select>
          <select className="input" value={form.trailer_id} onChange={(e) => setForm({ ...form, trailer_id: e.target.value })}>
            <option value="">Carreta (varia por viagem)</option>
            {carretas.map((v) => <option key={v.id} value={v.id}>{v.plate} — {v.model}</option>)}
          </select>
          <select className="input" value={form.driver_id} disabled={isMotorista} onChange={(e) => setForm({ ...form, driver_id: e.target.value })}>
            <option value="">{isMotorista ? 'Motorista (você)' : 'Motorista'}</option>
            {s.drivers.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
          </select>
          {!isMotorista && (
            <input className="input md:col-span-2" placeholder="Orçamento (R$)" inputMode="decimal" value={form.budget_limit} onChange={(e) => setForm({ ...form, budget_limit: e.target.value })} />
          )}
        </div>
        {form.vehicle_id && fixedDriverId && (
          <div className={`mt-2 rounded-xl p-2 text-sm ${form.driver_id === fixedDriverId ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300'}`}>
            🚛 Motorista fixo deste cavalo: <b>{fixedDriverName}</b>
            {form.driver_id === fixedDriverId
              ? ' ✓'
              : (
                <> — selecionado outro motorista. <button className="underline" onClick={() => setForm({ ...form, driver_id: fixedDriverId })}>Usar fixo</button></>
              )}
          </div>
        )}
        <button className="btn-primary mt-3" disabled={busy} onClick={create}>{busy ? 'Salvando…' : 'Salvar viagem'}</button>
        {isMotorista && <p className="mt-2 text-xs text-slate-400">Sua solicitação vai para aprovação do gerente. Acompanhe em Meu Painel.</p>}
      </div>
      <div className="no-print flex flex-wrap gap-2">
        {['todas', 'aguardando_aprovacao', 'aprovada', 'em_andamento', 'concluida', 'rejeitada'].map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={filter === f ? 'btn-primary px-3' : 'btn-ghost px-3'}>{f}</button>
        ))}
      </div>
      <div className="card overflow-x-auto no-print">
        <table className="table">
          <thead><tr><th>Destino</th><th>Cavalo</th><th>Carreta</th><th>Motorista</th><th>Início</th><th>Status</th><th>Planilha</th>{!isMotorista && <th>Ações</th>}</tr></thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id}>
                <td>{t.destination}</td>
                <td className="font-mono">{s.vehicles.find((v) => v.id === t.vehicle_id)?.plate ?? '—'}</td>
                <td className="font-mono">{s.vehicles.find((v) => v.id === t.trailer_id)?.plate ?? '—'}</td>
                <td>{s.drivers.find((d) => d.id === t.driver_id)?.full_name ?? '—'}</td>
                <td>{new Date(t.starts_at).toLocaleString('pt-BR')}</td>
                <td><span className="badge bg-white/10">{t.status}</span></td>
                <td><button className="btn-ghost px-2 py-1 text-xs" onClick={() => { setSheetId(t.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>📋 Abrir</button></td>
                {!isMotorista && (
                  <td className="flex flex-wrap gap-1">
                    {(['aprovada', 'rejeitada', 'em_andamento', 'concluida', 'cancelada'] as const).map((st) => (
                      <button key={st} className="btn-ghost px-2 py-1 text-xs" onClick={() => { s.update('trips', t.id, { status: st }); notify({ kind: 'trip', title: 'Viagem ' + st + ': ' + t.destination, link: '/trips' }); }}>{st}</button>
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
