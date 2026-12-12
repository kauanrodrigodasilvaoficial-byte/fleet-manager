import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Sobre — BOLETO RUN, jogo grátis brasileiro',
  description: 'BOLETO RUN é um jogo web gratuito feito no Brasil. Pegue PIX, fuja de boletos. Entenda como jogamos e como nos mantemos com anúncios.',
};

export default function SobrePage() {
  return (
    <main className="min-h-screen bg-[#0b0e14] text-zinc-200 flex justify-center px-4 py-10">
      <div className="w-full max-w-2xl bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 md:p-8">
        <Link href="/jogo" className="text-sm text-green-400 hover:underline">← Voltar ao jogo</Link>
        <h1 className="text-2xl font-black text-white mt-2">Sobre o BOLETO RUN</h1>
        <div className="space-y-4 text-sm leading-relaxed mt-4">
          <p>O <b className="text-white">BOLETO RUN</b> é um jogo web gratuito, feito no Brasil, que roda direto no navegador — sem baixar nada, sem cadastro.</p>
          <p><b className="text-white">Como jogar:</b> mova a carteira com o dedo ou setas ← →. Pegue o PIX verde para pontuar, desvie do BOLETO vermelho, colecione o $ dourado para bônus. Combo aumenta pontos. 3 vidas.</p>
          <p><b className="text-white">Por que é grátis?</b> Nos mantemos com anúncios pouco invasivos: 2 banners + 1 anúncio a cada 3 partidas + 1 anúncio opcional para reviver. Você nunca precisa pagar.</p>
          <p><b className="text-white">Quem faz?</b> Projeto independente brasileiro. Código próprio, arte original em canvas, sons sintetizados. Sem cópia de marcas: PIX e BOLETO são usados de forma paródica/educativa.</p>
          <p><b className="text-white">Onde jogar?</b> Aqui, no itch.io, CrazyGames e GameDistribution. Em breve na Play Store como PWA.</p>
        </div>
        <div className="flex gap-3 mt-8 text-sm">
          <Link href="/privacidade" className="underline text-zinc-300">Privacidade</Link>
          <Link href="/contato" className="underline text-zinc-300">Contato</Link>
          <Link href="/jogo" className="underline text-green-400">Jogar agora</Link>
        </div>
      </div>
    </main>
  );
}
