'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useFleet } from '@/lib/store-local';
import { useSession } from '@/lib/auth';
import { parseCommand, type FacilityResult } from '@/lib/facility';
import { setPrefill } from '@/lib/use-prefill';
import { fileToDataUrl } from '@/lib/photo';

const EXAMPLES = [
  'Quero lavar o cavalo ABC1D23',
  'Abastecer 20 litros de Arla no posto Ipiranga ABC1D23',
  'Trocar pneu da carreta XYZ1A23 com 80% de desgaste',
  'Viagem para Santos amanhã',
  'Registrar multa de R$ 130,16',
];

const PHOTO_MODULES = new Set(['fuel', 'expenses', 'fines', 'documents', 'maintenance']);

export default function Facility() {
  const s = useFleet();
  const { session } = useSession();
  const router = useRouter();
  useEffect(() => s.hydrate(), [s]);
  const [text, setText] = useState('');
  const [result, setResult] = useState<FacilityResult | null>(null);
  const [photo, setPhoto] = useState('');
  const [listening, setListening] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recRef = useRef<any>(null);

  const supportedMic = typeof window !== 'undefined' && Boolean((window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);

  function understand(input: string) {
    if (!input.trim() && !photo) {
      setResult(null);
      return;
    }
    const r = parseCommand(input, {
      vehicles: s.vehicles.map((v) => ({ id: v.id, plate: v.plate, brand: v.brand, model: v.model, vehicle_type: v.vehicle_type })),
      drivers: s.drivers.map((d) => ({ id: d.id, full_name: d.full_name })),
    });
    // "meu/minha/eu" = o próprio motorista logado.
    if (session?.driverId && /\bmeu\b|\bminha\b|\beu\b/.test(input.toLowerCase())) {
      r.filled.driver_id = session.driverId;
      const mine = s.vehicles.find((v) => v.responsible_driver_id === session.driverId);
      if (mine && !r.filled.vehicle_id && r.module !== 'trips') r.filled.vehicle_id = mine.id;
    }
    // Sem texto, só foto: sugere comprovante (abastecimento ou despesa).
    if (!input.trim() && photo) {
      r.module = 'expenses';
      r.href = '/expenses';
      r.label = 'Despesa de viagem';
      r.confidence = 'média';
      r.summary = 'Foto recebida — parece comprovante. Vou levar para Despesas (ou escolha Abastecimento).';
    }
    setResult(r);
  }

  function go(onlyOpen: boolean) {
    if (!result) return;
    if (!onlyOpen) {
      const data: Record<string, string> = { ...result.filled };
      if (photo && PHOTO_MODULES.has(result.module)) data.photo_data = photo;
      setPrefill(result.module, data);
    }
    router.push(result.href);
  }

  function toggleMic() {
    const w = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      alert('Este navegador não tem ditado por voz — digite ou use o microfone do teclado do celular.');
      return;
    }
    if (listening) {
      try { recRef.current?.stop(); } catch { /* ignore */ }
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'pt-BR';
      rec.interimResults = false;
      rec.onresult = (e: { results: { transcript: string }[][] }) => {
        const t = e.results[0][0].transcript;
        setText((v) => {
          const next = (v ? v + ' ' : '') + t;
          setTimeout(() => understand(next), 0);
          return next;
        });
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    try {
      setPhoto(await fileToDataUrl(file));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Falha ao ler a foto');
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">✨ Facilidades</h1>
        <p className="text-sm text-slate-400">Fale, escreva ou mande foto — eu levo você até a tela certa com os dados já preenchidos.</p>
      </div>

      <div className="card space-y-2">
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder='Ex.: "lavar o cavalo ABC1D23" ou "trocar pneu da carreta com 80%"'
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && understand(text)}
          />
          <button className={`btn-ghost px-4 ${listening ? '!border-red-500 text-red-300' : ''}`} onClick={toggleMic} title={supportedMic ? 'Falar' : 'Ditado indisponível'}>
            {listening ? '⏹' : '🎤'}
          </button>
          <label className="btn-ghost cursor-pointer px-4" title="Mandar foto">
            📷
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void onPhoto(e.target.files?.[0]).then(() => e.target.value = '')} />
          </label>
        </div>
        {photo && (
          <div className="flex items-center gap-2 text-sm">
            <img src={photo} alt="Anexo" className="h-12 w-12 rounded-xl object-cover" />
            <span className="text-slate-400">Foto anexada — vai junto ao preencher.</span>
            <button className="underline" onClick={() => setPhoto('')}>remover</button>
          </div>
        )}
        <button className="btn-primary w-full sm:w-auto" onClick={() => understand(text)}>Entender e levar →</button>
        <div className="flex flex-wrap gap-1">
          {EXAMPLES.map((ex) => (
            <button key={ex} className="btn-ghost px-2 py-1 text-xs" onClick={() => { setText(ex); understand(ex); }}>{ex}</button>
          ))}
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="mb-1 text-xs uppercase tracking-wider text-slate-400">Vou te levar para</div>
          <div className="text-xl font-bold">→ {result.label} <span className="badge bg-white/10">confiança {result.confidence}</span></div>
          <p className="mt-1 text-sm text-slate-300">{result.summary}</p>
          {Object.keys(result.filled).length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {Object.entries(result.filled).map(([k, v]) => (
                <span key={k} className="badge bg-emerald-500/15 text-emerald-300">{k}: {v.length > 40 ? v.slice(0, 40) + '…' : v}</span>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => go(false)}>✓ Levar e preencher</button>
            <button className="btn-ghost" onClick={() => go(true)}>Só abrir a tela</button>
          </div>
        </div>
      )}
    </div>
  );
}
