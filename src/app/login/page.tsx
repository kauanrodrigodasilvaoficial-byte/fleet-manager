'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, demoRole, useSession } from '@/lib/auth';

function Form() {
  const { login } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('admin@fleet.local');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="mx-4 mt-10 max-w-md card sm:mx-auto lg:mt-24">
      <div className="mb-1 text-2xl font-bold">Fleet Manager</div>
      <p className="mb-4 text-sm text-slate-400">Acesso demo por perfil (Supabase Auth em produção — ver docs).</p>
      <label className="mb-2 block text-xs text-slate-400">E-mail do perfil</label>
      <input className="input mb-3" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@fleet.local" />
      <input className="input mb-3" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha (se o acesso tiver)" />
      <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
        {['admin@fleet.local', 'gerente@fleet.local', 'motorista@fleet.local', 'financeiro@fleet.local'].map((e) => (
          <button key={e} className="btn-ghost truncate px-2 py-1 text-[11px]" onClick={() => setEmail(e)}>{e.split('@')[0]}</button>
        ))}
      </div>
      {err && <div className="mb-3 rounded-xl bg-red-300/10 p-2 text-sm text-red-300">{err}</div>}
      <button
        className="btn-primary w-full"
        onClick={() => {
          const r = demoRole(email);
          if (login(email, password)) router.replace(r === 'motorista' ? '/driver' : r === 'superadmin' ? '/empresas' : '/dashboard');
          else setErr('Acesso não encontrado, desativado ou senha incorreta.');
        }}
      >
        Entrar
      </button>
      <p className="mt-3 text-xs text-slate-500">Senha demo: qualquer (ambiente local). Em produção, login via Supabase Auth com RLS multiempresa.</p>
    </div>
  );
}

export default function Login() {
  return (
    <AuthProvider>
      <Form />
    </AuthProvider>
  );
}
