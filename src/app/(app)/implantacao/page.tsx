'use client';
import { useEffect, useMemo, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSession } from '@/lib/auth';
import { getCompany, setCompany } from '@/lib/company';
import { ConfirmDelete } from '@/components/ConfirmDelete';

// Assistente de implantação: cadastra os dados reais da empresa passo a passo,
// importa CSV e limpa a demonstração. Só admin/gerente.
function parseCsv(text: string): string[][] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const delim = lines[0].includes(';') ? ';' : ',';
  return lines.map((l) => l.split(delim).map((c) => c.trim().replace(/^"|"$/g, '')));
}

const isHeader = (c: string) => /placa|nome|marca|veiculo|motorista/i.test(c);

function toISODate(s: string): string {
  const m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return s;
}

export default function Implantacao() {
  const s = useFleet();
  const { session, refreshCompany } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [step, setStep] = useState(0);
  const [company, setCompanyForm] = useState({ name: '', cnpj: '' });
  const [veh, setVeh] = useState({ plate: '', brand: '', model: '', vehicle_type: 'Cavalo' });
  const [drv, setDrv] = useState({ full_name: '', phone: '', cnh_category: 'E', cnh_expires_at: '' });
  const [fixMap, setFixMap] = useState<Record<string, string>>({});
  const [depot, setDepot] = useState({ name: '', radius_m: '300', pos: null as null | { lat: number; lng: number } });
  const [csv, setCsv] = useState('');
  const [csvKind, setCsvKind] = useState<'vehicles' | 'drivers'>('vehicles');
  const [msg, setMsg] = useState('');
  const [wiping, setWiping] = useState(false);

  useEffect(() => {
    const c = getCompany();
    setCompanyForm({ name: c.name === 'Transportadora Modelo' ? '' : c.name, cnpj: c.cnpj });
  }, []);

  const done = useMemo(() => ({
    company: getCompany().name !== 'Transportadora Modelo',
    vehicles: s.vehicles.length > 0,
    drivers: s.drivers.length > 0,
    depots: s.depots.length > 0,
  }), [s.vehicles.length, s.drivers.length, s.depots.length]);

  const steps = ['Empresa', 'Cavalos e carretas', 'Motoristas + fixo', 'Depósitos', 'Revisão e limpeza'];

  async function importCsv() {
    const rows = parseCsv(csv).filter((r, i) => !(i === 0 && r.length && isHeader(r[0])));
    if (!rows.length) {
      setMsg('Cole a planilha primeiro (uma linha por item).');
      return;
    }
    let n = 0;
    if (csvKind === 'vehicles') {
      for (const r of rows) {
        if (!r[0]) continue;
        s.add('vehicles', { id: crypto.randomUUID(), plate: r[0].toUpperCase(), brand: r[1] ?? '', model: r[2] ?? '', manufacture_year: Number(r[3]) || undefined, color: r[4] ?? '', vehicle_type: r[5] || 'Cavalo', fuel_type: r[6] || 'Diesel S10', odometer_km: Number(String(r[7] ?? '0').replace(/\./g, '').replace(',', '.')) || 0, status: 'disponivel', responsible_driver_id: null });
        n++;
      }
    } else {
      for (const r of rows) {
        if (!r[0] || r[0].length < 3) continue;
        s.add('drivers', { id: crypto.randomUUID(), full_name: r[0], phone: r[1] ?? '', cnh_category: r[2] || 'E', cnh_expires_at: toISODate(r[3] ?? ''), status: 'ativo' });
        n++;
      }
    }
    setCsv('');
    setMsg(`${n} registro(s) importados. ✓`);
  }

  if (session && session.role !== 'admin' && session.role !== 'gerente') {
    return <div className="card">Acesso restrito à gestão.</div>;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">🚀 Implantação — dados reais</h1>
      <div className="flex flex-wrap gap-1">
        {steps.map((t, i) => (
          <button key={t} onClick={() => setStep(i)} className={step === i ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-ghost px-3 py-1.5 text-xs'}>
            {i + 1}. {t} {(i === 0 && done.company) || (i === 1 && done.vehicles) || (i === 2 && done.drivers) || (i === 3 && done.depots) ? '✓' : ''}
          </button>
        ))}
      </div>
      {msg && <div className="rounded-xl bg-brand-600/15 p-2 text-sm">{msg}</div>}

      {step === 0 && (
        <div className="card space-y-2">
          <div className="font-semibold">1. Empresa</div>
          <input className="input" placeholder="Nome da empresa" value={company.name} onChange={(e) => setCompanyForm({ ...company, name: e.target.value })} />
          <input className="input" placeholder="CNPJ (opcional)" value={company.cnpj} onChange={(e) => setCompanyForm({ ...company, cnpj: e.target.value })} />
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => { if (!company.name.trim()) return setMsg('Informe o nome da empresa.'); setCompany({ name: company.name.trim(), cnpj: company.cnpj.trim() }); refreshCompany(); setMsg('Empresa salva. ✓'); setStep(1); }}>Salvar e continuar →</button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="card space-y-2">
          <div className="font-semibold">2. Cavalos e carretas ({s.vehicles.length})</div>
          <div className="grid gap-2 md:grid-cols-5">
            <input className="input" placeholder="Placa" value={veh.plate} onChange={(e) => setVeh({ ...veh, plate: e.target.value })} />
            <input className="input" placeholder="Marca" value={veh.brand} onChange={(e) => setVeh({ ...veh, brand: e.target.value })} />
            <input className="input" placeholder="Modelo" value={veh.model} onChange={(e) => setVeh({ ...veh, model: e.target.value })} />
            <select className="input" value={veh.vehicle_type} onChange={(e) => setVeh({ ...veh, vehicle_type: e.target.value })}>
              {['Cavalo', 'Carreta', 'Toco', 'Truck', 'Utilitário', 'Van', 'Outro'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <button className="btn-primary" onClick={() => { if (!veh.plate || !veh.brand || !veh.model) return setMsg('Preencha placa, marca e modelo.'); s.add('vehicles', { id: crypto.randomUUID(), plate: veh.plate.toUpperCase(), brand: veh.brand, model: veh.model, vehicle_type: veh.vehicle_type, fuel_type: 'Diesel S10', odometer_km: 0, status: 'disponivel', responsible_driver_id: null }); setVeh({ plate: '', brand: '', model: '', vehicle_type: 'Cavalo' }); setMsg('Veículo cadastrado. ✓'); }}>＋ Adicionar</button>
          </div>
          <ImportBox csv={csv} setCsv={setCsv} kind={csvKind} setKind={setCsvKind} onImport={importCsv} template="placa;marca;modelo;ano;cor;tipo;combustivel;odometro" />
          <ul className="max-h-48 space-y-1 overflow-auto text-sm">
            {s.vehicles.map((v) => <li key={v.id} className="rounded-xl bg-white/[0.03] p-2"><span className="font-mono font-bold">{v.plate}</span> · {v.brand} {v.model} · <span className="badge bg-white/10">{v.vehicle_type ?? 'Cavalo'}</span></li>)}
          </ul>
          <button className="btn-ghost" onClick={() => setStep(2)}>Continuar →</button>
        </div>
      )}

      {step === 2 && (
        <div className="card space-y-2">
          <div className="font-semibold">3. Motoristas + motorista fixo ({s.drivers.length})</div>
          <div className="grid gap-2 md:grid-cols-4">
            <input className="input" placeholder="Nome completo" value={drv.full_name} onChange={(e) => setDrv({ ...drv, full_name: e.target.value })} />
            <input className="input" placeholder="Telefone" value={drv.phone} onChange={(e) => setDrv({ ...drv, phone: e.target.value })} />
            <input className="input" placeholder="Categoria CNH" value={drv.cnh_category} onChange={(e) => setDrv({ ...drv, cnh_category: e.target.value })} />
            <input className="input" type="date" value={drv.cnh_expires_at} onChange={(e) => setDrv({ ...drv, cnh_expires_at: e.target.value })} />
          </div>
          <button className="btn-primary" onClick={() => { if (drv.full_name.length < 3) return setMsg('Informe o nome.'); s.add('drivers', { id: crypto.randomUUID(), ...drv, status: 'ativo' }); setDrv({ full_name: '', phone: '', cnh_category: 'E', cnh_expires_at: '' }); setMsg('Motorista cadastrado. ✓'); }}>＋ Adicionar</button>
          <ImportBox csv={csv} setCsv={setCsv} kind={csvKind} setKind={setCsvKind} onImport={importCsv} template="nome;telefone;cnh_categoria;cnh_validade(AAAA-MM-DD)" />
          <div className="font-semibold">Vínculo fixo (cavalo → motorista)</div>
          {s.vehicles.filter((v) => (v.vehicle_type ?? 'Cavalo') !== 'Carreta').map((v) => (
            <div key={v.id} className="flex items-center gap-2 rounded-xl bg-white/[0.03] p-2 text-sm">
              <span className="font-mono font-bold">{v.plate}</span>
              <select className="input flex-1" value={fixMap[v.id] ?? v.responsible_driver_id ?? ''} onChange={(e) => { const id = e.target.value; setFixMap({ ...fixMap, [v.id]: id }); s.update('vehicles', v.id, { responsible_driver_id: id || null }); }}>
                <option value="">Sem fixo</option>
                {s.drivers.filter((d) => d.status === 'ativo').map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
              </select>
            </div>
          ))}
          <button className="btn-ghost" onClick={() => setStep(3)}>Continuar →</button>
        </div>
      )}

      {step === 3 && (
        <div className="card space-y-2">
          <div className="font-semibold">4. Depósitos / filiais ({s.depots.length})</div>
          <div className="grid gap-2 md:grid-cols-2">
            <input className="input" placeholder="Nome (ex.: CD São Paulo)" value={depot.name} onChange={(e) => setDepot({ ...depot, name: e.target.value })} />
            <button className="btn-ghost" onClick={() => { if (!('geolocation' in navigator)) return setMsg('GPS indisponível.'); navigator.geolocation.getCurrentPosition((p) => { setDepot((d) => ({ ...d, pos: { lat: p.coords.latitude, lng: p.coords.longitude } })); setMsg('Localização capturada. ✓'); }, () => setMsg('Autorize o GPS.')); }}>
              {depot.pos ? `📍 ${depot.pos.lat.toFixed(4)}, ${depot.pos.lng.toFixed(4)}` : '📍 Usar minha localização'}
            </button>
          </div>
          <button className="btn-primary" onClick={() => { if (!depot.name || !depot.pos) return setMsg('Informe o nome e capture a localização.'); s.add('depots', { id: crypto.randomUUID(), name: depot.name, lat: depot.pos.lat, lng: depot.pos.lng, radius_m: 300 }); setDepot({ name: '', radius_m: '300', pos: null }); setMsg('Depósito cadastrado. ✓'); }}>＋ Adicionar</button>
          <ul className="space-y-1 text-sm">
            {s.depots.map((d) => <li key={d.id} className="rounded-xl bg-white/[0.03] p-2">🏭 <b>{d.name}</b> · {d.lat.toFixed(4)}, {d.lng.toFixed(4)}</li>)}
          </ul>
          <button className="btn-ghost" onClick={() => setStep(4)}>Continuar →</button>
        </div>
      )}

      {step === 4 && (
        <div className="card space-y-2">
          <div className="font-semibold">5. Revisão e limpeza</div>
          <ul className="text-sm text-slate-300">
            <li>🏢 Empresa: <b>{getCompany().name || '—'}</b></li>
            <li>🚛 Veículos/carretas: <b>{s.vehicles.length}</b> · 🧑‍✈️ Motoristas: <b>{s.drivers.length}</b> · 🏭 Depósitos: <b>{s.depots.length}</b></li>
          </ul>
          <p className="text-sm text-slate-400">Apague os dados de demonstração para começar do zero (só mantém o que você cadastrou? Não — apaga TUDO, inclusive o que cadastrou. Use antes de cadastrar, ou cadastre depois).</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost !border-red-500/40 text-red-300" onClick={() => setWiping(true)}>🗑 Apagar tudo e começar do zero</button>
          </div>
          <ConfirmDelete
            open={wiping}
            itemName="TODOS os dados do aparelho (cadastros, viagens, histórico)"
            onCancel={() => setWiping(false)}
            onConfirm={() => { s.clearAll(); setWiping(false); setMsg('Base limpa. Cadastre os dados reais. ✓'); }}
          />
        </div>
      )}
    </div>
  );
}

function ImportBox({ csv, setCsv, kind, setKind, onImport, template }: {
  csv: string; setCsv: (v: string) => void; kind: 'vehicles' | 'drivers'; setKind: (k: 'vehicles' | 'drivers') => void;
  onImport: () => void; template: string;
}) {
  async function onFile(file: File | undefined) {
    if (!file) return;
    setCsv(await file.text());
  }
  return (
    <div className="rounded-xl bg-white/[0.03] p-2">
      <div className="mb-1 text-sm font-semibold">Importar planilha CSV</div>
      <div className="mb-1 flex gap-2">
        <button className={kind === 'vehicles' ? 'btn-primary px-2 py-1 text-xs' : 'btn-ghost px-2 py-1 text-xs'} onClick={() => setKind('vehicles')}>Veículos</button>
        <button className={kind === 'drivers' ? 'btn-primary px-2 py-1 text-xs' : 'btn-ghost px-2 py-1 text-xs'} onClick={() => setKind('drivers')}>Motoristas</button>
        <label className="btn-ghost cursor-pointer px-2 py-1 text-xs">📂 Arquivo<input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => void onFile(e.target.files?.[0] ?? undefined)} /></label>
        <button className="btn-ghost px-2 py-1 text-xs" onClick={() => { void navigator.clipboard?.writeText(template).catch(() => {}); }}>Copiar modelo</button>
      </div>
      <textarea className="input font-mono text-xs" rows={3} placeholder={`Cole aqui. Modelo: ${template}`} value={csv} onChange={(e) => setCsv(e.target.value)} />
      <button className="btn-primary mt-2 px-3 py-1.5 text-xs" onClick={onImport}>⬆ Importar</button>
    </div>
  );
}
