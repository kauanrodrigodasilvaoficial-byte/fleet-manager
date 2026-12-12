import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Regulamento Torneio — BOLETO RUN',
  description: 'Regulamento do torneio semanal gratuito BOLETO RUN: participação grátis, critério de habilidade, prêmio de 5% dos ads via Pix.',
};

export default function RegulamentoPage() {
  return (
    <main className="min-h-screen bg-[#0b0e14] text-zinc-200 flex justify-center px-4 py-10">
      <div className="w-full max-w-2xl bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6">
        <Link href="/torneio" className="text-sm text-green-400">← Voltar ao torneio</Link>
        <h1 className="text-2xl font-black text-white mt-2">Regulamento — Torneio Semanal</h1>
        <p className="text-xs text-zinc-500 mb-4">Vigência: 2026 • Entrada sempre GRÁTIS • Sem aposta</p>
        <div className="space-y-3 text-sm leading-relaxed">
          <p><b>1. O que é:</b> concurso gratuito de habilidade no jogo BOLETO RUN. Vence quem fizer mais pontos jogando, não há sorteio.</p>
          <p><b>2. Quem pode:</b> qualquer pessoa com acesso ao link. Menores de 18 jogam com supervisão do responsável. Uma pessoa = um apelido.</p>
          <p><b>3. Como participar:</b> jogue em /jogo, bata recorde e salve no ranking local. Semana conta de segunda 00h a domingo 23h59 (Brasília).</p>
          <p><b>4. Prêmio:</b> top 1 da semana recebe até R$15 via Pix, custeado com ~5% da receita de anúncios do projeto. Se a receita for menor, o prêmio cai proporcionalmente (mínimo R$5). Sem acumulação.</p>
          <p><b>5. Desempate:</b> maior combo, depois print/vídeo com data, depois sorteio público no TikTok.</p>
          <p><b>6. Anti-fraude:</b> prints editados, 2 nomes pro mesmo celular ou bot desclassificam. Podemos pedir vídeo da partida.</p>
          <p><b>7. Pagamento:</b> toda segunda-feira, via Pix para chave do ganhador que responder nosso contato em até 7 dias. Não pedimos senha nem taxa.</p>
          <p><b>8. Privacidade (LGPD):</b> usamos só apelido + pontos + UF opcional. Contato: nazilaia38@gmail.com. Peça exclusão quando quiser.</p>
          <p><b>9. Sem aposta:</b> é proibido cobrar/pagar para participar. Qualquer cobrança é fraude — denuncie.</p>
        </div>
        <div className="flex gap-3 mt-6 text-sm">
          <Link href="/torneio" className="underline text-green-400">Ver torneio</Link>
          <Link href="/privacidade" className="underline text-zinc-400">Privacidade</Link>
          <Link href="/jogo" className="underline text-zinc-400">Jogar</Link>
        </div>
      </div>
    </main>
  );
}
