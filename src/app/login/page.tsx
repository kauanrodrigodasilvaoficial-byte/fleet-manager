'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, demoRole, useSession } from '@/lib/auth';

function Form() {
  const { login } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="mx-4 mt-10 max-w-md card sm:mx-auto lg:mt-24">
      <div className="mb-1 text-2xl font-bold">VIGOR</div>
      <p className="mb-4 text-sm text-slate-400">Acesso com e-mail e senha cadastrados pelo administrador em Usuários.</p>
      <label className="mb-2 block text-xs text-slate-400">E-mail</label>
      <input className="input mb-3" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" />
      <input className="input mb-3" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" />
      {err && <div className="mb-3 rounded-xl bg-red-300/10 p-2 text-sm text-red-300">{err}</div>}
      <button
        className="btn-primary w-full"
        onClick={() => {
          const r = demoRole(email);
          if (login(email, password)) router.replace(r === 'motorista' ? '/driver' : '/dashboard');
          else setErr('Acesso não encontrado, desativado ou senha incorreta.');
        }}
      >
        Entrar
      </button>
      <p className="mt-3 text-xs text-slate-500">Primeiro acesso? Entre como master para cadastrar a equipe.</p>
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
