'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useFleet } from '@/lib/store-local';

type CalItem = { label: string; href: string };

export default function CalendarPage() {
  const s = useFleet();
  useEffect(() => s.hydrate(), [s]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const days = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const total = new Date(y, m, 0).getDate();
    const out: { date: string; items: CalItem[] }[] = [];
    for (let d = 1; d <= total; d++) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const items: CalItem[] = [];
      for (const t of s.trips) if (t.starts_at.slice(0, 10) === iso) items.push({ label: `🗺️ ${t.destination} (${t.status})`, href: '/trips' });
      for (const mnt of s.maintenances) if (mnt.serviced_at === iso) items.push({ label: `🔧 ${mnt.service_type}`, href: '/maintenance' });
      for (const w of s.washes) if (w.washed_at === iso) items.push({ label: `🧼 Lavagem ${s.vehicles.find((v) => v.id === w.vehicle_id)?.plate ?? ''}`, href: '/wash' });
      for (const doc of s.docs) if (doc.expires_at === iso) items.push({ label: `📄 Vence: ${doc.title}`, href: '/documents' });
      out.push({ date: iso, items });
    }
    void first;
    return out;
  }, [month, s]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Calendário operacional</h1>
      <div className="card flex items-center gap-2">
        <input className="input w-48" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <span className="text-sm text-slate-400">Viagens · manutenções · lavagens · vencimentos</span>
      </div>
      <div className="grid gap-2 md:grid-cols-4">
        {days.map((d) => (
          <div key={d.date} className="card min-h-24">
            <div className="text-xs font-bold text-slate-300">{d.date.slice(8)}/{d.date.slice(5, 7)}</div>
            <ul className="mt-1 space-y-1 text-xs">{d.items.map((it, i) => <li key={i}><Link className="underline decoration-dotted underline-offset-2" href={it.href}>{it.label}</Link></li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}
