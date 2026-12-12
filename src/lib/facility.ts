// Motor de entendimento da aba Facilidades (mini-IA local, sem custo).
// Interpreta texto em português, identifica o módulo + entidades (placa,
// valores, litros, datas, motorista) e devolve para onde levar + o que preencher.

export interface FleetRef {
  vehicles: { id: string; plate: string; brand?: string; model?: string; vehicle_type?: string }[];
  drivers: { id: string; full_name: string }[];
}

export interface FacilityResult {
  module: string;
  href: string;
  label: string;
  confidence: 'alta' | 'média' | 'baixa';
  filled: Record<string, string>;
  missing: string[];
  summary: string;
}

const MODULES: { id: string; href: string; label: string; keys: string[] }[] = [
  { id: 'fuel', href: '/fuel', label: 'Abastecimento', keys: ['abastec', 'combustivel', 'diesel', 'arla', 's10', 's500', 'posto', 'litro', 'tanque', 'completar'] },
  { id: 'expenses', href: '/expenses', label: 'Despesa de viagem', keys: ['despesa', 'pedagio', 'comprovante', 'nota', 'recibo', 'cupom', 'hospedag', 'hotel', 'alimenta', 'comida', 'lanche', 'refeicao', 'estaciona', 'reembolso'] },
  { id: 'trips', href: '/trips', label: 'Viagem', keys: ['viagem', 'viajar', 'entrega', 'coleta', 'destino', 'carregamento', 'frete', 'rota'] },
  { id: 'maintenance', href: '/maintenance', label: 'Manutenção', keys: ['manutencao', 'revisao', 'troca de oleo', 'oleo', 'oficina', 'quebr', 'defeito', 'problema', 'barulho', 'freio', 'pastilha', 'suspensao', 'correia', 'filtro', 'alinhamento', 'balanceamento'] },
  { id: 'tires', href: '/tires', label: 'Pneu', keys: ['pneu', 'calibragem', 'calibrar', 'rodizio', 'recapagem', 'desgaste', 'fur'] },
  { id: 'wash', href: '/wash', label: 'Lavagem', keys: ['lavar', 'lavagem', 'limpeza', 'limpar', 'higieniz'] },
  { id: 'tracking', href: '/tracking', label: 'Rastreamento', keys: ['rastrear', 'rastreamento', 'onde esta', 'localizacao', 'localizar', 'gps', 'iniciar viagem', 'encerrar viagem', 'cheguei'] },
  { id: 'fines', href: '/fines', label: 'Multa', keys: ['multa', 'infracao', 'autuacao', 'recurso de multa'] },
  { id: 'documents', href: '/documents', label: 'Documento', keys: ['documento', 'crlv', 'cnh', 'licenciamento', 'ipva', 'seguro'] },
  { id: 'checklists', href: '/checklists', label: 'Checklist', keys: ['checklist', 'vistoria', 'inspecao', 'conferencia do'] },
  { id: 'drivers', href: '/drivers', label: 'Motorista', keys: ['motorista', 'contratar', 'demitir', 'afastar'] },
  { id: 'vehicles', href: '/vehicles', label: 'Veículo', keys: ['caminhao novo', 'comprar', 'veiculo novo', 'cadastrar veiculo', 'cavalo novo', 'carreta nova'] },
  { id: 'occurrences', href: '/occurrences', label: 'Ocorrência', keys: ['ocorrencia', 'acidente', 'batida', 'avaria', 'roubo', 'furto'] },
  { id: 'calendar', href: '/calendar', label: 'Calendário', keys: ['calendario', 'agenda', 'compromisso', 'programacao'] },
  { id: 'finance', href: '/finance', label: 'Financeiro', keys: ['financeiro', 'fechamento', 'prestacao', 'fatur'] },
  { id: 'reports', href: '/reports', label: 'Relatório', keys: ['relatorio', 'quanto gast'] },
  { id: 'driver', href: '/driver', label: 'Meu Painel', keys: ['meu painel', 'minhas viagens', 'meu cavalo'] },
];

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function findPlate(raw: string): string | null {
  const m = raw.match(/\b([A-Z]{3}\d[A-Z\d]\d{2}|[A-Z]{3}-?\d{4})\b/i);
  return m ? m[1].toUpperCase().replace('-', '') : null;
}

function findMoney(raw: string): string | null {
  const m = raw.match(/(\d{1,6}(?:[.,]\d{3})*[.,]\d{2})\b/);
  if (!m) return null;
  return m[1].replace(/\./g, '').replace(',', '.');
}

function findLiters(n: string): string | null {
  const m = n.match(/(\d+(?:[.,]\d+)?)\s*(?:l\b|litros?)/);
  return m ? m[1].replace(',', '.') : null;
}

function findPct(n: string): string | null {
  const m = n.match(/(\d{1,3})\s*%/);
  return m ? m[1] : null;
}

function findTireCode(raw: string): string | null {
  const m = raw.match(/\bpn[-\s]?\d+\b/i);
  return m ? m[0].toUpperCase().replace(/\s+/g, '') : null;
}

function findStation(n: string): string | null {
  const m = n.match(/posto\s+([a-z0-9 \-']+)/);
  return m ? m[1].trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : null;
}

function findDestination(n: string): string | null {
  const m = n.match(/(?:para|destino|entrega em|coleta em)\s+([^,.!?]+?)(?:\s+dia|\s+amanha|\s+hoje|\s+com\s|\s+no\s|$)/);
  if (!m) return null;
  const d = m[1].trim();
  return d ? d : null;
}

function findDate(n: string): string | null {
  const at8 = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T08:00`;
  if (/\bamanha\b/.test(n)) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return at8(d);
  }
  if (/\bhoje\b/.test(n)) return at8(new Date());
  const m = n.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (m) {
    const now = new Date();
    const year = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : now.getFullYear();
    return `${year}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T08:00`;
  }
  return null;
}

const FRIENDLY: Record<string, string> = {
  vehicle_id: 'veículo/cavalo', trailer_id: 'carreta', driver_id: 'motorista', destination: 'destino',
  liters: 'litros', price: 'preço', odometer_km: 'hodômetro', amount: 'valor', code: 'código do pneu',
  service_type: 'descrição do serviço', starts_at: 'data/hora',
};

export function parseCommand(raw: string, fleet: FleetRef): FacilityResult {
  const n = norm(raw);
  const filled: Record<string, string> = {};

  // Entidades genéricas
  const plate = findPlate(raw);
  const vehicle = plate ? fleet.vehicles.find((v) => v.plate.toUpperCase() === plate) : undefined;
  let pickedVehicle = vehicle;
  if (!pickedVehicle) {
    const cands = fleet.vehicles.filter((v) => {
      const hay = norm(`${v.brand ?? ''} ${v.model ?? ''}`);
      return hay.length > 3 && (n.includes(hay) || (v.model && v.model.length > 3 && n.includes(norm(v.model))));
    });
    if (cands.length === 1) pickedVehicle = cands[0];
  }
  // "a carreta" com só uma cadastrada? resolve; com várias, pede qual.
  if (!pickedVehicle && /\bcarreta\b/.test(n)) {
    const carts = fleet.vehicles.filter((v) => (v.vehicle_type ?? '') === 'Carreta');
    if (carts.length === 1) pickedVehicle = carts[0];
  }
  if (!pickedVehicle && /\bcavalo\b|\bcaminhao\b/.test(n)) {
    const trucks = fleet.vehicles.filter((v) => (v.vehicle_type ?? 'Cavalo') !== 'Carreta');
    if (trucks.length === 1) pickedVehicle = trucks[0];
  }
  const money = findMoney(raw);
  const liters = findLiters(n);
  const pct = findPct(n);

  // Módulo por palavras-chave (maior pontuação vence)
  let best = { score: 0, mod: MODULES.find((m) => m.id === 'assistant') ?? { id: 'assistant', href: '/assistant', label: 'Assistente IA', keys: [] as string[] } };
  for (const mod of MODULES) {
    let score = 0;
    for (const k of mod.keys) if (n.includes(norm(k))) score += k.length > 6 ? 2 : 1;
    if (score > best.score) best = { score, mod };
  }

  const drvName = (() => {
    for (const d of fleet.drivers) {
      const parts = norm(d.full_name).split(/\s+/).filter((w) => w.length >= 3);
      if (parts.some((p) => n.includes(p))) return d.id;
    }
    return null;
  })();

  const id = best.mod.id;
  switch (id) {
    case 'wash':
      if (pickedVehicle) filled.vehicle_id = pickedVehicle.id;
      break;
    case 'tires': {
      if (pickedVehicle) filled.vehicle_id = pickedVehicle.id;
      const code = findTireCode(raw);
      if (code) filled.code = code;
      if (pct) filled.wear_pct = pct;
      const pos: string[] = [];
      if (/\bdianteir[oa]\b/.test(n)) pos.push('Dianteiro');
      if (/\btraseir[oa]\b/.test(n)) pos.push('Traseiro');
      if (/\besq\b/.test(n)) pos.push('ESQ');
      if (/\bdir\b/.test(n)) pos.push('DIR');
      if (/\bestepe\b/.test(n)) pos.push('Estepe');
      if (pos.length) filled.position = pos.join(' ');
      break;
    }
    case 'fuel':
      if (pickedVehicle) filled.vehicle_id = pickedVehicle.id;
      if (liters) filled.liters = liters;
      if (/\barla\b/.test(n)) filled.fuel_type = 'Arla 32';
      else if (/\bs500\b/.test(n)) filled.fuel_type = 'Diesel S500';
      else if (/\bdiesel\b|\bs10\b/.test(n)) filled.fuel_type = 'Diesel S10';
      {
        const st = findStation(n);
        if (st) filled.station = st;
      }
      break;
    case 'trips': {
      const dest = findDestination(n);
      if (dest) filled.destination = dest;
      if (pickedVehicle) {
        if ((pickedVehicle.vehicle_type ?? '') === 'Carreta') filled.trailer_id = pickedVehicle.id;
        else filled.vehicle_id = pickedVehicle.id;
      }
      if (drvName) filled.driver_id = drvName;
      const dt = findDate(n);
      if (dt) filled.starts_at = dt;
      break;
    }
    case 'maintenance':
      if (pickedVehicle) filled.vehicle_id = pickedVehicle.id;
      if (/oleo/.test(n)) filled.service_type = 'Troca de óleo';
      else if (/freio/.test(n)) filled.service_type = 'Revisão de freios';
      else if (/filtro/.test(n)) filled.service_type = 'Troca de filtros';
      break;
    case 'expenses':
      if (money) filled.amount = money;
      if (/pedagio/.test(n)) filled.category = 'pedagio';
      else if (/hotel|hospedag/.test(n)) filled.category = 'hospedagem';
      else if (/alimenta|comida|lanche|refeicao|restaurante/.test(n)) filled.category = 'alimentacao';
      else if (/estaciona/.test(n)) filled.category = 'estacionamento';
      break;
    case 'fines':
      if (money) filled.amount = money;
      break;
    case 'vehicles':
    case 'drivers':
    case 'documents':
    case 'tracking':
    case 'checklists':
    case 'occurrences':
    case 'calendar':
    case 'reports':
    case 'finance':
    case 'assistant':
    case 'driver':
      break;
  }

  const REQUIRED: Record<string, string[]> = {
    wash: ['vehicle_id'],
    tires: ['vehicle_id'],
    fuel: ['vehicle_id', 'liters'],
    trips: ['destination'],
    maintenance: ['vehicle_id'],
    expenses: ['amount'],
    fines: ['amount'],
  };
  const missing = (REQUIRED[id] ?? []).filter((k) => !filled[k]).map((k) => FRIENDLY[k] ?? k);

  const bits: string[] = [];
  if (pickedVehicle) bits.push(`${(pickedVehicle.vehicle_type ?? '') === 'Carreta' ? 'carreta' : 'cavalo'} ${pickedVehicle.plate}`);
  if (filled.destination) bits.push(`destino ${filled.destination}`);
  if (filled.liters) bits.push(`${filled.liters} L`);
  if (filled.fuel_type) bits.push(filled.fuel_type);
  if (filled.station) bits.push(filled.station);
  if (filled.amount) bits.push(`R$ ${Number(filled.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  if (filled.wear_pct) bits.push(`desgaste ${filled.wear_pct}%`);
  if (filled.code) bits.push(`pneu ${filled.code}`);

  return {
    module: id,
    href: best.mod.href,
    label: best.mod.label,
    confidence: best.score >= 3 ? 'alta' : best.score >= 1 ? 'média' : 'baixa',
    filled,
    missing,
    summary: best.score === 0
      ? 'Não entendi o destino — vou levar ao Assistente IA para conversar sobre os dados.'
      : `Entendi: ${best.mod.label}${bits.length ? ' · ' + bits.join(' · ') : ''}.${missing.length ? ` Falta: ${missing.join(', ')} (pode completar na tela).` : ' Tudo certo — é só conferir e salvar.'}`,
  };
}
