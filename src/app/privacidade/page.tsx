import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Política de Privacidade — BOLETO RUN',
  description: 'Política de Privacidade do jogo BOLETO RUN. Transparência sobre cookies, anúncios e dados.',
};

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-[#0b0e14] text-zinc-200 flex justify-center px-4 py-10">
      <div className="w-full max-w-2xl bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 md:p-8">
        <Link href="/jogo" className="text-sm text-green-400 hover:underline">← Voltar ao jogo</Link>
        <h1 className="text-2xl font-black text-white mt-2 mb-1">Política de Privacidade — BOLETO RUN</h1>
        <p className="text-xs text-zinc-500 mb-6">Última atualização: 12 de dezembro de 2026</p>

        <div className="space-y-4 text-sm leading-relaxed">
          <p>O BOLETO RUN é um jogo gratuito mantido com exibição de anúncios. Esta página explica, de forma simples, como tratamos dados, em conformidade com a LGPD (Lei nº 13.709/2018).</p>

          <h2 className="text-white font-bold mt-4">1. Dados que coletamos</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><b>Pontuação e recorde local:</b> salvos apenas no seu navegador (localStorage). Não enviamos para servidores sem seu consentimento.</li>
            <li><b>Dados de navegação:</b> páginas visitadas, tipo de dispositivo e tempo de jogo, via ferramentas de analytics, se ativadas.</li>
            <li><b>Ranking (quando ativado):</b> apelido e pontuação, se você optar por salvar no ranking.</li>
          </ul>

          <h2 className="text-white font-bold mt-4">2. Cookies e anúncios</h2>
          <p>Utilizamos cookies e tecnologias semelhantes para:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Exibir anúncios personalizados ou não personalizados via Google AdSense e parceiros (GameDistribution, CrazyGames, Monetag).</li>
            <li>Medir audiência e evitar fraude de cliques.</li>
          </ul>
          <p>O Google usa cookies para veicular anúncios com base em visitas anteriores. Você pode desativar a personalização em <b>Configurações de anúncios do Google</b> e consultar como o Google usa dados em google.com/policies/privacy/partners.</p>

          <h2 className="text-white font-bold mt-4">3. Base legal (LGPD)</h2>
          <p>Tratamos dados com base em legítimo interesse (manter o jogo gratuito via ads), consentimento (cookies não essenciais) e obrigação legal, quando aplicável.</p>

          <h2 className="text-white font-bold mt-4">4. Seus direitos</h2>
          <p>Você pode solicitar acesso, correção, anonimização ou exclusão de dados pessoais pelo e-mail abaixo. Respondemos em até 15 dias.</p>

          <h2 className="text-white font-bold mt-4">5. Crianças</h2>
          <p>O jogo é livre, mas menores de 13 anos devem jogar com supervisão dos responsáveis.</p>

          <h2 className="text-white font-bold mt-4">6. Contato do responsável</h2>
          <p>E-mail: <b>nazilaia38@gmail.com</b><br />
          Responsável: BOLETO RUN — Projeto independente Brasil</p>

          <h2 className="text-white font-bold mt-4">7. Alterações</h2>
          <p>Podemos atualizar esta política. A versão vigente estará sempre nesta URL: /privacidade</p>
        </div>

        <div className="flex gap-3 mt-8 text-sm">
          <Link href="/contato" className="underline text-zinc-300">Contato</Link>
          <Link href="/sobre" className="underline text-zinc-300">Sobre o jogo</Link>
          <Link href="/jogo" className="underline text-green-400">Jogar agora</Link>
        </div>
      </div>
    </main>
  );
}
