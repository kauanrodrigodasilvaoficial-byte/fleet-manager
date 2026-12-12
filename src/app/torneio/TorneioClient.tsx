'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getBrowserClient } from '@/lib/supabase';

interface Rank {
  nome: string;
  pontos: number;
  uf?: string;
}

const PREMIO_SEMANAL = 'R$15 via Pix (5% da receita de ads)';

function semanaId() {
  const d = new Date();
  const umJan = new Date(d.getFullYear(), 0, 1);
  const semana = Math.ceil(((d.getTime() - umJan.getTime()) / 86400000 + umJan.getDay() + 1) / 7);
  return `${d.getFullYear()}-S${semana}`;
}

export default function TorneioClient() {
  const [rank, setRank] = useState<Rank[]>([]);
  const [filtroUF, setFiltroUF] = useState('BR');
  const [semana] = useState(semanaId());

  useEffect(() => {
    async function carregar() {
      // 1) tenta Supabase (grátis, mundial). Sem config, cai pro local.
      try {
        const sb = getBrowserClient();
        if (sb) {
          const { data } = await sb
            .from('boleto_ranking')
            .select('apelido,pontos')
            .order('pontos', { ascending: false })
            .limit(50);
          if (data && data.length) {
            setRank(data.map((r: { apelido: string; pontos: number }) => ({ nome: r.apelido, pontos: r.pontos })));
            return;
          }
        }
      } catch { /* fallback local */ }
      try {
        const local = JSON.parse(localStorage.getItem('boleto-run-ranking-v2') || '[]') as { nome: string; pontos: number }[];
        setRank(local);
      } catch { setRank([]); }
    }
    carregar();
  }, []);

  const filtrado = filtroUF === 'BR' ? rank : rank.filter((r) => (r.uf || 'BR') === filtroUF);

  return (
    <main className="min-h-screen bg-[#0b0e14] text-white flex justify-center px-3 py-6">
      <div className="w-full max-w-md">
        <Link href="/jogo" className="text-sm text-green-400">← Voltar ao jogo</Link>
        <h1 className="text-2xl font-black mt-1">🏆 TORNEIO SEMANAL</h1>
        <p className="text-xs text-zinc-400">Semana {semana} • entrada GRÁTIS • habilidade, não sorte</p>

        <div className="mt-3 bg-gradient-to-r from-yellow-500/20 to-green-500/20 border border-yellow-500/40 rounded-xl p-4">
          <p className="text-sm font-bold text-yellow-300">Prêmio desta semana</p>
          <p className="text-xl font-black">{PREMIO_SEMANAL}</p>
          <p className="text-[11px] text-zinc-400 mt-1">Pago toda segunda via Pix. Top 1 da semana. Grátis pra participar — jogue no /jogo e salve no ranking.</p>
        </div>

        <div className="flex gap-2 mt-3">
          {['BR', 'SP', 'RJ', 'MG'].map((uf) => (
            <button
              key={uf}
              onClick={() => setFiltroUF(uf)}
              className={`flex-1 py-2 rounded-lg text-sm font-bold border ${filtroUF === uf ? 'bg-white text-black' : 'bg-zinc-900 border-zinc-800 text-zinc-300'}`}
            >
              {uf === 'BR' ? '🇧🇷 Brasil' : uf}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-zinc-500 mt-1">v1: filtro Brasil + UFs exemplo. Mundial e todas UFs liberam com 1k jogadores (Supabase).</p>

        <div className="mt-3 bg-zinc-900/70 border border-zinc-800 rounded-xl p-3">
          {filtrado.length === 0 ? (
            <p className="text-sm text-zinc-400">Ninguém pontuou ainda essa semana. Seja o primeiro — <Link href="/jogo" className="text-green-400 underline">jogar agora</Link></p>
          ) : (
            filtrado.slice(0, 20).map((r, i) => (
              <div key={i} className="flex justify-between text-sm py-1 border-b border-zinc-800/60 last:border-0">
                <span>{i + 1}. {r.nome} {i === 0 && '👑'}</span>
                <b>{r.pontos}</b>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2 mt-3">
          <Link href="/jogo" className="flex-1 text-center bg-green-500 text-black font-black py-3 rounded-xl">▶ JOGAR TORNEIO</Link>
          <Link href="/regulamento" className="flex-1 text-center bg-zinc-800 font-bold py-3 rounded-xl">Regulamento</Link>
        </div>
        <p className="text-[11px] text-zinc-500 mt-2 text-center">Dica TikTok: poste seu top com #boletoRun — vale como prova em caso de empate.</p>
      </div>
    </main>
  );
}
