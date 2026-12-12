'use client';
import { useEffect, useMemo } from 'react';
import { useFleet } from '@/lib/store-local';
import { getCompany } from '@/lib/company';
import { BRL, downloadCsv, downloadPdf, downloadXlsx } from '@/lib/exports';

export default function Reports() {
  const s = useFleet();
  useEffect(() => s.hydrate(), [s]);

  const costByVehicle = useMemo(() => s.vehicles.map((v) => {
    const fuel = s.fuelings.filter((f) => f.vehicle_id === v.id).reduce((a, b) => a + b.total_value, 0);
    const maint = s.maintenances.filter((m) => m.vehicle_id === v.id).reduce((a, b) => a + b.total_value, 0);
    const exp = s.expenses.filter((e) => s.trips.find((t) => t.id === e.trip_id)?.vehicle_id === v.id).reduce((a, b) => a + b.amount, 0);
    const total = fuel + maint + exp;
    return { placa: v.plate, modelo: `${v.brand} ${v.model}`, tipo: v.vehicle_type ?? 'Cavalo', km: v.odometer_km, combustivel: fuel, manutencao: maint, despesas: exp, total, custo_por_km: v.odometer_km ? total / v.odometer_km : 0 };
  }), [s]);

  const byDriver = useMemo(() => s.drivers.map((d) => {
    const vehIds = new Set(s.vehicles.filter((v) => v.responsible_driver_id === d.id).map((v) => v.id));
    const fuel = s.fuelings.filter((f) => vehIds.has(f.vehicle_id)).reduce((a, b) => a + b.total_value, 0);
    const exp = s.expenses.filter((e) => { const t = s.trips.find((t) => t.id === e.trip_id); return t?.driver_id === d.id; }).reduce((a, b) => a + b.amount, 0);
    return { motorista: d.full_name, combustivel: fuel, despesas: exp, total: fuel + exp };
  }), [s]);

  const fuelRows = useMemo(() => [...s.fuelings].reverse().map((f) => ({
    Data: new Date(f.fueled_at).toLocaleString('pt-BR'),
    Veículo: s.vehicles.find((v) => v.id === f.vehicle_id)?.plate ?? '',
    Tipo: f.fuel_type ?? 'Diesel S10',
    Litros: f.liters,
    'R$/L': f.price_per_liter,
    Total: f.total_value,
    Hodômetro: f.odometer_km,
    Posto: f.station ?? '',
  })), [s]);

  const company = getCompany();
  const meta = [`${company.name}${company.cnpj ? ` · CNPJ ${company.cnpj}` : ''}`, `Gerado em ${new Date().toLocaleString('pt-BR')}`];

  function exportExcel() {
    downloadXlsx(`relatorio-frota-${new Date().toISOString().slice(0, 10)}`, [
      { name: 'Custo por veículo', rows: costByVehicle.map((r) => ({ Placa: r.placa, Modelo: r.modelo, Tipo: r.tipo, Km: r.km, Combustível: r.combustivel, Manutenção: r.manutencao, Despesas: r.despesas, Total: r.total, 'R$/km': Number(r.custo_por_km.toFixed(3)) })) },
      { name: 'Custo por motorista', rows: byDriver.map((r) => ({ Motorista: r.motorista, Combustível: r.combustivel, Despesas: r.despesas, Total: r.total })) },
      { name: 'Abastecimentos', rows: fuelRows },
    ]);
  }

  function exportPdf() {
    downloadPdf({
      fileName: `relatorio-frota-${new Date().toISOString().slice(0, 10)}`,
      title: `Fleet Manager — Custo por veículo (${company.name})`,
      meta,
      head: ['Placa', 'Modelo', 'Total', 'R$/km'],
      body: costByVehicle.map((r) => [r.placa, r.modelo, BRL(r.total), r.custo_por_km.toFixed(3)]),
      foot: ['TOTAL', '', BRL(costByVehicle.reduce((a, b) => a + b.total, 0)), ''],
    });
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Relatórios</h1>
      <div className="card">
        <div className="mb-2 font-semibold">Custo por veículo</div>
        <div className="mb-3 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={exportExcel}>⬇ Excel (.xlsx)</button>
          <button className="btn-ghost" onClick={exportPdf}>⬇ PDF</button>
          <button className="btn-ghost" onClick={() => downloadCsv('custo-por-veiculo', costByVehicle.map((r) => ({ placa: r.placa, modelo: r.modelo, km: r.km, combustivel: r.combustivel, manutencao: r.manutencao, despesas: r.despesas, total: r.total, custo_por_km: Number(r.custo_por_km.toFixed(3)) })))}>⬇ CSV</button>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Placa</th><th>Modelo</th><th>Total</th><th>R$/km</th></tr></thead>
            <tbody>
              {costByVehicle.map((r) => (
                <tr key={r.placa}>
                  <td className="font-mono">{r.placa}</td>
                  <td>{r.modelo}</td>
                  <td>{BRL(r.total)}</td>
                  <td>{r.custo_por_km.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-400">O Excel sai com 3 abas (veículos, motoristas, abastecimentos) e colunas ajustadas. O PDF sai tabulado, pronto para enviar.</p>
      </div>
    </div>
  );
}
