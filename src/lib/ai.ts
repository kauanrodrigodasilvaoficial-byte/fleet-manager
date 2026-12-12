// Camada de IA intercambiável (§23). Provedor padrão: API compatível OpenAI.
// Sem AI_API_KEY o sistema usa o motor local de heurísticas (sempre funcional, sem custo).

export interface AIFleetSummary {
  totalCost: number;
  byCategory: Record<string, number>;
  avgKmL: number | null;
  worstVehicles: { id: string; label: string; cost: number; costPerKm: number | null }[];
  alerts: string[];
  recommendations: string[];
}

export interface FleetSnapshot {
  vehicles: { id: string; plate: string; model?: string; odometer_km: number }[];
  fuelings: { vehicle_id: string; liters: number; total_value: number; odometer_km: number; fueled_at: string }[];
  maintenances: { vehicle_id: string; total_value: number; serviced_at: string }[];
  expenses: { vehicle_id?: string; category: string; amount: number }[];
  tires: { vehicle_id?: string | null; wear_pct: number; code: string }[];
  fines: { vehicle_id?: string | null; amount: number; status: string }[];
}

export function analyzeLocal(snapshot: FleetSnapshot): AIFleetSummary {
  const byCategory: Record<string, number> = {};
  const add = (k: string, v: number) => { byCategory[k] = (byCategory[k] ?? 0) + v; };
  let fuelCost = 0, liters = 0;
  for (const f of snapshot.fuelings) { fuelCost += f.total_value; liters += f.liters; add('combustivel', f.total_value); }
  let maintCost = 0;
  for (const m of snapshot.maintenances) { maintCost += m.total_value; add('manutencao', m.total_value); }
  for (const e of snapshot.expenses) add(e.category, e.amount);
  const totalCost = Object.values(byCategory).reduce((a, b) => a + b, 0);

  // km/L médio global (aproximação por veículo)
  const byVeh = new Map<string, { min: number; max: number; l: number }>();
  for (const f of snapshot.fuelings) {
    const cur = byVeh.get(f.vehicle_id) ?? { min: f.odometer_km, max: f.odometer_km, l: 0 };
    cur.min = Math.min(cur.min, f.odometer_km); cur.max = Math.max(cur.max, f.odometer_km); cur.l += f.liters;
    byVeh.set(f.vehicle_id, cur);
  }
  let dist = 0, l = 0;
  byVeh.forEach((v) => { if (v.max > v.min && v.l > 0) { dist += v.max - v.min; l += v.l; } });
  const avgKmL = l > 0 && dist > 0 ? dist / l : null;

  const costByVeh = new Map<string, number>();
  const bump = (id: string, v: number) => costByVeh.set(id, (costByVeh.get(id) ?? 0) + v);
  for (const f of snapshot.fuelings) bump(f.vehicle_id, f.total_value);
  for (const m of snapshot.maintenances) bump(m.vehicle_id, m.total_value);
  for (const e of snapshot.expenses) if (e.vehicle_id) bump(e.vehicle_id, e.amount);
  const odo = new Map(snapshot.vehicles.map((v) => [v.id, v.odometer_km]));
  const worstVehicles = Array.from(costByVeh.entries())
    .map(([id, cost]) => {
      const veh = snapshot.vehicles.find((v) => v.id === id);
      const km = odo.get(id) ?? 0;
      return { id, label: veh ? `${veh.plate} ${veh.model ?? ''}`.trim() : id.slice(0, 8), cost, costPerKm: km > 0 ? cost / km : null };
    })
    .sort((a, b) => b.cost - a.cost).slice(0, 5);

  const alerts: string[] = [];
  const recommendations: string[] = [];
  if (avgKmL != null && avgKmL < 3) { alerts.push(`Consumo médio global baixo: ${avgKmL.toFixed(2)} km/L.`); recommendations.push('Auditar abastecimentos e estilo de condução; verificar calibragem e manutenção preventiva.'); }
  for (const t of snapshot.tires) if (t.wear_pct >= 80) alerts.push(`Pneu ${t.code} com desgaste de ${t.wear_pct}%.`);
  const pendingFines = snapshot.fines.filter((f) => f.status === 'pendente');
  if (pendingFines.length) alerts.push(`${pendingFines.length} multa(s) pendente(s).`);
  const top = worstVehicles[0];
  if (top && worstVehicles.length > 1) {
    const second = worstVehicles[1];
    if (second.cost > 0 && top.cost > second.cost * 1.5) {
      alerts.push(`${top.label} custa 50%+ acima do segundo maior gasto.`);
      recommendations.push(`Priorizar revisão de ${top.label}: pneus, freios, injeção e histórico de abastecimentos.`);
    }
  }
  if (!alerts.length) recommendations.push('Operação dentro do padrão. Manter programa de preventiva e calibragem semanal.');
  return { totalCost, byCategory, avgKmL, worstVehicles, alerts, recommendations };
}

export async function askAssistant(question: string, snapshot: FleetSnapshot): Promise<string> {
  const apiKey = process.env.AI_API_KEY ?? '';
  const summary = analyzeLocal(snapshot);
  const local = answerLocal(question, snapshot, summary);
  if (!apiKey) return local + '\n\n(Motor local ativo — configure AI_API_KEY para respostas generativas. Nenhum dado foi inventado.)';
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.AI_MODEL ?? 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          { role: 'system', content: `Você é o assistente do Fleet Manager. Responda SOMENTE com base neste resumo JSON (não invente): ${JSON.stringify(summary)}. Se faltar dado, diga que não há dados suficientes. Respeite LGPD: sem CPF/CNH completos.` },
          { role: 'user', content: question },
        ],
      }),
    });
    if (!res.ok) throw new Error(`IA HTTP ${res.status}`);
    const json = await res.json() as { choices?: { message?: { content?: string } }[] };
    return json.choices?.[0]?.message?.content ?? local;
  } catch (e) {
    return local + `\n\n(Provedor IA indisponível: ${e instanceof Error ? e.message : String(e)}. Resposta do motor local.)`;
  }
}

function answerLocal(q: string, snap: FleetSnapshot, s: AIFleetSummary): string {
  const t = q.toLowerCase();
  const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (t.includes('combust')) return `Gasto com combustível: ${money(s.byCategory['combustivel'] ?? 0)}. Média global: ${s.avgKmL != null ? s.avgKmL.toFixed(2) + ' km/L' : 'sem dados suficientes'}.`;
  if (t.includes('manuten')) return `Gasto com manutenção: ${money(s.byCategory['manutencao'] ?? 0)}.`;
  if (t.includes('pneu')) {
    const bad = snap.tires.filter((x) => x.wear_pct >= 70);
    return bad.length ? `Pneus próximos da troca: ${bad.map((x) => `${x.code} (${x.wear_pct}%)`).join(', ')}.` : 'Nenhum pneu crítico no momento.';
  }
  if (t.includes('multa')) {
    const p = snap.fines.filter((f) => f.status === 'pendente');
    const tot = p.reduce((a, b) => a + b.amount, 0);
    return p.length ? `${p.length} multa(s) pendente(s), total ${money(tot)}.` : 'Nenhuma multa pendente.';
  }
  if (t.includes('mais gast') || t.includes('maior custo')) {
    const w = s.worstVehicles[0];
    return w ? `Maior custo: ${w.label} — ${money(w.cost)}${w.costPerKm != null ? ` (${money(w.costPerKm)}/km)` : ''}.` : 'Sem dados de custo por veículo.';
  }
  if (t.includes('relat') || t.includes('resumo') || t.includes('mês') || t.includes('mes')) {
    return `Resumo: custo total ${money(s.totalCost)}. Combustível ${money(s.byCategory['combustivel'] ?? 0)} | Manutenção ${money(s.byCategory['manutencao'] ?? 0)}. Alertas: ${s.alerts.length ? s.alerts.join(' ') : 'nenhum'}. Recomendações: ${s.recommendations.join(' ')}`;
  }
  return `Resumo operacional: custo total ${money(s.totalCost)} em ${snap.vehicles.length} veículo(s). ${s.alerts.join(' ') || 'Sem alertas críticos.'} ${s.recommendations.join(' ')}`;
}
