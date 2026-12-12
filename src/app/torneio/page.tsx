import type { Metadata } from 'next';
import TorneioClient from './TorneioClient';

export const metadata: Metadata = {
  title: 'Torneio Semanal BOLETO RUN — grátis, prêmio via Pix',
  description: 'Torneio gratuito de habilidade: jogue de graça, some pontos na semana, top 1 leva prêmio via Pix pago com 5% dos ads.',
};

export default function TorneioPage() {
  return <TorneioClient />;
}
