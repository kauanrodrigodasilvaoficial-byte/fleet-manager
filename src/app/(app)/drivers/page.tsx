'use client';
import { useEffect, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSyncStore } from '@/lib/sync';
import { useSession } from '@/lib/auth';
import { getActiveCompanyId } from '@/lib/company';
import { findUserByEmail, upsertUser } from '@/lib/users-registry';

export default function Drivers() {
  const s = useFleet();
  const save = useSyncStore((x) => x.save);
  const { session } = useSession();
  useEffect(() => s.hydrate(), [s]);
  const [form, setForm] = useState({ full_name: '', phone: '', cnh_category: 'E', cnh_expires_at: '', access_email: '', access_password: '' });

  const isMotorista = session?.role === 'motorista';
  // Motorista observa apenas o próprio registro; não altera nada.
  const list = isMotorista && session?.driverId ? s.drivers.filter((d) => d.id === session.driverId) : s.drivers;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Motoristas</h1>
      {!isMotorista && (
        <div className="card">
          <div className="mb-2 font-semibold">Novo motorista</div>
          <div className="grid gap-2 md:grid-cols-4">
            <input className="input" placeholder="Nome completo" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            <input className="input" placeholder="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="input" placeholder="Categoria CNH" value={form.cnh_category} onChange={(e) => setForm({ ...form, cnh_category: e.target.value })} />
            <input className="input" type="date" value={form.cnh_expires_at} onChange={(e) => setForm({ ...form, cnh_expires_at: e.target.value })} />
            <input className="input md:col-span-2" placeholder="E-mail de acesso do motorista (cria o login)" value={form.access_email} onChange={(e) => setForm({ ...form, access_email: e.target.value })} />
            <input className="input" type="password" placeholder="Senha do acesso (opcional)" value={form.access_password} onChange={(e) => setForm({ ...form, access_password: e.target.value })} />
          </div>
          <button
            className="btn-primary mt-3"
            onClick={async () => {
              if (form.full_name.length < 3) return alert('Informe o nome.');
              const email = form.access_email.trim().toLowerCase();
              if (email && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || findUserByEmail(email))) return alert('E-mail de acesso inválido ou já em uso.');
              const id = crypto.randomUUID();
              const row = { id, full_name: form.full_name, phone: form.phone, cnh_category: form.cnh_category, cnh_expires_at: form.cnh_expires_at, status: 'ativo' };
              s.add('drivers', row);
              await save('drivers', { ...row, company_id: 'local' });
              if (email) {
                upsertUser({ id: crypto.randomUUID(), name: form.full_name, email, role: 'motorista', companyId: getActiveCompanyId(), driverId: id, password: form.access_password || undefined, active: true });
                alert(`Acesso criado para ${email}. Passe o e-mail${form.access_password ? ' e a senha' : ''} ao motorista.`);
              }
              setForm({ full_name: '', phone: '', cnh_category: 'E', cnh_expires_at: '', access_email: '', access_password: '' });
            }}
          >
            Salvar motorista
          </button>
          <p className="mt-2 text-xs text-slate-400">O vínculo com o cavalo é feito em Veículos → Motorista fixo.</p>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Nome</th><th>Telefone</th><th>CNH</th><th>Vencimento</th><th>Cavalo fixo</th><th>Status</th></tr></thead>
          <tbody>
            {list.map((d) => {
              const fixed = s.vehicles.find((v) => v.responsible_driver_id === d.id);
              return (
                <tr key={d.id}>
                  <td className="font-semibold">{d.full_name}</td>
                  <td>{d.phone}</td>
                  <td>{d.cnh_category}</td>
                  <td>{d.cnh_expires_at || '—'}</td>
                  <td>{fixed ? <span className="font-mono font-bold">{fixed.plate} · {fixed.model}</span> : <span className="text-slate-500">—</span>}</td>
                  <td>
                    {isMotorista
                      ? <span className="badge bg-white/10">{d.status}</span>
                      : (
                        <select className="input w-32" value={d.status} onChange={(e) => s.update('drivers', d.id, { status: e.target.value })}>
                          {['ativo', 'afastado', 'desligado'].map((x) => <option key={x} value={x}>{x}</option>)}
                        </select>
                      )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
