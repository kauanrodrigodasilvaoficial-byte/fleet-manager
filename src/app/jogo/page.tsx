import type { Metadata } from 'next';
import JogoPixBoleto from './JogoPixBoleto';

export const metadata: Metadata = {
  title: 'BOLETO RUN — Fuja dos Boletos, Pegue o Pix | Jogo grátis',
  description:
    'Jogo grátis viciante: mova a carteira, pegue o PIX verde e desvie dos BOLETOS vermelhos. 30 segundos viciantes. Jogue no celular!',
  openGraph: {
    title: 'BOLETO RUN — Consegui 1.250 pontos, duvido você bater',
    description: 'Pegue o PIX, fuja do BOLETO. Jogo grátis de 30s. Jogue agora!',
    type: 'website',
  },
};

export default function JogoPage() {
  return <JogoPixBoleto />;
}
