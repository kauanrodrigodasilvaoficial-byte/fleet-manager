import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Contato — BOLETO RUN',
  description: 'Fale com a equipe do BOLETO RUN: suporte, parcerias, anúncios e patrocínio.',
};

export default function ContatoPage() {
  return (
    <main className="min-h-screen bg-[#0b0e14] text-zinc-200 flex justify-center px-4 py-10">
      <div className="w-full max-w-2xl bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 md:p-8">
        <Link href="/jogo" className="text-sm text-green-400 hover:underline">← Voltar ao jogo</Link>
        <h1 className="text-2xl font-black text-white mt-2">Contato</h1>
        <p className="text-sm text-zinc-400 mt-1 mb-6">Respondemos em até 2 dias úteis. Para AdSense, mantenha esta página no ar com e-mail real.</p>

        <div className="space-y-3 text-sm">
          <div className="bg-black/40 border border-zinc-800 rounded-xl p-4">
            <p className="font-bold text-white">📩 E-mail oficial</p>
            <p>nazilaia38@gmail.com</p>
            <p className="text-xs text-zinc-500 mt-1">Troque pelo seu Gmail real antes de enviar para aprovação. Ex: boletorun.contato@gmail.com</p>
          </div>
          <div className="bg-black/40 border border-zinc-800 rounded-xl p-4">
            <p className="font-bold text-white">💰 Anúncios e patrocínio local</p>
            <p>Quer sua marca no menu do jogo? R$100/mês. Mande assunto: PATROCÍNIO.</p>
          </div>
          <div className="bg-black/40 border border-zinc-800 rounded-xl p-4">
            <p className="font-bold text-white">🎮 Reskin para lojas</p>
            <p>Fazemos versão com sua marca por R$297. Mande assunto: RESKIN.</p>
          </div>
          <div className="bg-black/40 border border-zinc-800 rounded-xl p-4">
            <p className="font-bold text-white">🐞 Suporte / bug</p>
            <p>Mande print + modelo do celular. Assunto: BUG.</p>
          </div>
        </div>

        <div className="flex gap-3 mt-8 text-sm">
          <Link href="/privacidade" className="underline text-zinc-300">Privacidade</Link>
          <Link href="/sobre" className="underline text-zinc-300">Sobre</Link>
          <Link href="/jogo" className="underline text-green-400">Jogar</Link>
        </div>
      </div>
    </main>
  );
}
