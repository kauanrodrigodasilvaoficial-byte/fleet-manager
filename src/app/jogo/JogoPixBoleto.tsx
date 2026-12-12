'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';

type Fase = 'menu' | 'jogando' | 'gameover';
type ItemTipo = 'pix' | 'boleto' | 'gold';

interface Item {
  x: number;
  y: number;
  vy: number;
  vx: number;
  tipo: ItemTipo;
  r: number;
  rot: number;
}

interface RankEntry {
  nome: string;
  pontos: number;
  data: string;
}

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '';
const ADSENSE_SLOT_BANNER = process.env.NEXT_PUBLIC_ADSENSE_SLOT || '';
const RANK_KEY = 'boleto-run-ranking-v2';

const SKINS = [
  { id: 'padrao', emoji: '👛', nome: 'Padrão', preco: 'Grátis', codigo: '' },
  { id: 'ouro', emoji: '👜', nome: 'Ouro', preco: 'R$2,99', codigo: 'OURO-4X8K' },
  { id: 'ninja', emoji: '🎒', nome: 'Ninja', preco: 'R$4,99', codigo: 'NINJA-9Q2M' },
  { id: 'rei', emoji: '👑', nome: 'Rei do Pix', preco: 'R$4,99', codigo: 'REI-7Z3P' },
];
const MAPAS = [
  { id: 'noite', nome: 'Noite SP', preco: 'Grátis', codigo: '', c1: '#0b0e14', c2: '#131a2a' },
  { id: 'neon', nome: 'Favela Neon', preco: 'R$6,99', codigo: 'NEON-2W5T', c1: '#160b2e', c2: '#3b0764' },
  { id: 'espaco', nome: 'Espaço', preco: 'R$9,99', codigo: 'SPACE-8K1N', c1: '#020617', c2: '#0c4a6e' },
];
const CODIGO_NOADS = 'NOADS-VITALICIO';

export default function JogoPixBoleto() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const somLigadoRef = useRef(true);
  const skinRef = useRef('padrao');
  const mapaRef = useRef('noite');

  const [fase, setFase] = useState<Fase>('menu');
  const [pontos, setPontos] = useState(0);
  const [recorde, setRecorde] = useState(0);
  const [vidas, setVidas] = useState(3);
  const [combo, setCombo] = useState(0);
  const [nivel, setNivel] = useState(1);
  const [partidas, setPartidas] = useState(0);
  const [mostrarInterstitial, setMostrarInterstitial] = useState(false);
  const [contagemAd, setContagemAd] = useState(5);
  const [podeReviver, setPodeReviver] = useState(true);
  const [vendoRewarded, setVendoRewarded] = useState(false);
  const [somLigado, setSomLigado] = useState(true);
  const [flashDano, setFlashDano] = useState(false);
  const [ranking, setRanking] = useState<RankEntry[]>([]);
  const [nomeJogador, setNomeJogador] = useState('');
  const [salvouRank, setSalvouRank] = useState(false);
  const [skin, setSkin] = useState('padrao');
  const [mapa, setMapa] = useState('noite');
  const [semAds, setSemAds] = useState(false);
  const [lojaAberta, setLojaAberta] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [msgLoja, setMsgLoja] = useState('');

  const estadoRef = useRef({
    pontos: 0,
    vidas: 3,
    combo: 0,
    nivel: 1,
    playerX: 0.5,
    itens: [] as Item[],
    ultimoSpawn: 0,
    tempoInicio: 0,
    gameOver: false,
    teclas: { esq: false, dir: false },
  });

  // ---------- SOM (WebAudio, sem arquivos) ----------
  const beep = useCallback((freq: number, dur = 0.1, tipo: OscillatorType = 'square', vol = 0.12, atraso = 0) => {
    if (!somLigadoRef.current) return;
    try {
      if (!audioCtxRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AC();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const t0 = ctx.currentTime + atraso;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* som é opcional */
    }
  }, []);

  const somPix = useCallback((comboAtual: number) => {
    beep(Math.min(900, 520 + comboAtual * 18), 0.09, 'square', 0.1);
  }, [beep]);

  const somGold = useCallback(() => {
    beep(880, 0.1, 'sine', 0.14);
    beep(1318, 0.14, 'sine', 0.14, 0.09);
  }, [beep]);

  const somDano = useCallback(() => {
    beep(160, 0.25, 'sawtooth', 0.16);
    beep(90, 0.3, 'sawtooth', 0.12, 0.05);
  }, [beep]);

  const somGameOver = useCallback(() => {
    beep(400, 0.15, 'triangle', 0.14);
    beep(280, 0.15, 'triangle', 0.14, 0.14);
    beep(160, 0.3, 'triangle', 0.14, 0.28);
  }, [beep]);

  const somClick = useCallback(() => {
    beep(700, 0.06, 'square', 0.08);
  }, [beep]);

  const alternarSom = useCallback(() => {
    const novo = !somLigadoRef.current;
    somLigadoRef.current = novo;
    setSomLigado(novo);
    localStorage.setItem('boleto-run-som', novo ? '1' : '0');
    if (novo) beep(700, 0.07, 'square', 0.1);
  }, [beep]);

  // ---------- LOAD INICIAL ----------
  useEffect(() => {
    const salvo = localStorage.getItem('boleto-run-recorde');
    if (salvo) setRecorde(parseInt(salvo, 10) || 0);
    const p = localStorage.getItem('boleto-run-partidas');
    if (p) setPartidas(parseInt(p, 10) || 0);
    const s = localStorage.getItem('boleto-run-som');
    if (s === '0') {
      somLigadoRef.current = false;
      setSomLigado(false);
    }
    try {
      const rk = localStorage.getItem(RANK_KEY);
      if (rk) setRanking(JSON.parse(rk) as RankEntry[]);
    } catch { /* ignore */ }
    const nomeSalvo = localStorage.getItem('boleto-run-nome');
    if (nomeSalvo) setNomeJogador(nomeSalvo);
    const sk = localStorage.getItem('boleto-run-skin');
    if (sk) setSkin(sk);
    const mp = localStorage.getItem('boleto-run-mapa');
    if (mp) setMapa(mp);
    if (localStorage.getItem('boleto-run-noads') === '1') setSemAds(true);
  }, []);

  const desbloquearCodigo = useCallback(() => {
    const c = codigo.trim().toUpperCase();
    if (!c) return;
    const skinAchada = SKINS.find((sk) => sk.codigo === c);
    const mapaAchado = MAPAS.find((m) => m.codigo === c);
    if (skinAchada) {
      setSkin(skinAchada.id);
      localStorage.setItem('boleto-run-skin', skinAchada.id);
      setMsgLoja(`✅ ${skinAchada.nome} desbloqueada!`);
      beep(880, 0.12, 'sine', 0.14);
      return;
    }
    if (mapaAchado) {
      setMapa(mapaAchado.id);
      localStorage.setItem('boleto-run-mapa', mapaAchado.id);
      setMsgLoja(`✅ Mapa ${mapaAchado.nome} desbloqueado!`);
      beep(880, 0.12, 'sine', 0.14);
      return;
    }
    if (c === CODIGO_NOADS) {
      setSemAds(true);
      localStorage.setItem('boleto-run-noads', '1');
      setMsgLoja('✅ SEM ADS ativado pra sempre! Obrigado!');
      beep(880, 0.12, 'sine', 0.14);
      return;
    }
    setMsgLoja('❌ Código inválido. Confira no WhatsApp.');
  }, [codigo, beep]);

  const salvarRecorde = useCallback((pts: number) => {
    setRecorde((ant) => {
      if (pts > ant) {
        localStorage.setItem('boleto-run-recorde', String(pts));
        return pts;
      }
      return ant;
    });
  }, []);

  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);
  useEffect(() => {
    mapaRef.current = mapa;
  }, [mapa]);

  const iniciarJogo = useCallback(() => {
    somClick();
    const st = estadoRef.current;
    st.pontos = 0;
    st.vidas = 3;
    st.combo = 0;
    st.nivel = 1;
    st.itens = [];
    st.tempoInicio = performance.now();
    st.gameOver = false;
    st.ultimoSpawn = 0;
    setPontos(0);
    setVidas(3);
    setCombo(0);
    setNivel(1);
    setPodeReviver(true);
    setMostrarInterstitial(false);
    setVendoRewarded(false);
    setSalvouRank(false);
    setFlashDano(false);
    setFase('jogando');
  }, [somClick]);

  const finalizarJogo = useCallback(() => {
    const st = estadoRef.current;
    st.gameOver = true;
    somGameOver();
    salvarRecorde(st.pontos);
    const novasPartidas = partidas + 1;
    setPartidas(novasPartidas);
    localStorage.setItem('boleto-run-partidas', String(novasPartidas));
    setSalvouRank(false);
    setFase('gameover');
    const noads = localStorage.getItem('boleto-run-noads') === '1';
    if (!noads && novasPartidas % 3 === 0) {
      setMostrarInterstitial(true);
      setContagemAd(5);
    }
  }, [partidas, salvarRecorde, somGameOver]);

  const salvarNoRanking = useCallback(() => {
    const pts = estadoRef.current.pontos;
    if (pts <= 0 || salvouRank) return;
    const nome = (nomeJogador.trim() || 'VOCÊ').slice(0, 16).toUpperCase();
    localStorage.setItem('boleto-run-nome', nome);
    setRanking((ant) => {
      const novo = [...ant, { nome, pontos: pts, data: new Date().toISOString().slice(0, 10) }]
        .sort((a, b) => b.pontos - a.pontos)
        .slice(0, 10);
      localStorage.setItem(RANK_KEY, JSON.stringify(novo));
      return novo;
    });
    setSalvouRank(true);
    somGold();
  }, [nomeJogador, salvouRank, somGold]);

  const qualificadoRanking = pontos > 0 && !salvouRank && (ranking.length < 10 || pontos > (ranking[ranking.length - 1]?.pontos ?? 0));

  // Contagem interstitial
  useEffect(() => {
    if (!mostrarInterstitial) return;
    if (contagemAd <= 0) return;
    const t = setTimeout(() => setContagemAd((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [mostrarInterstitial, contagemAd]);

  // ---- LOOP PRINCIPAL ----
  useEffect(() => {
    if (fase !== 'jogando') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let largura = 0;
    let altura = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      largura = rect.width;
      altura = rect.height;
      canvas.width = Math.floor(largura * dpr);
      canvas.height = Math.floor(altura * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const st = estadoRef.current;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') st.teclas.esq = true;
      if (e.key === 'ArrowRight' || e.key === 'd') st.teclas.dir = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') st.teclas.esq = false;
      if (e.key === 'ArrowRight' || e.key === 'd') st.teclas.dir = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onMove = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const rel = (clientX - rect.left) / rect.width;
      st.playerX = Math.max(0.06, Math.min(0.94, rel));
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.buttons === 0 && 'ontouchstart' in window) return;
      onMove(e.clientX);
    };
    const onPointerDown = (e: PointerEvent) => onMove(e.clientX);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0].clientX);
    };
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });

    let ultimo = performance.now();

    const loop = (agora: number) => {
      if (st.gameOver) return;
      const dt = Math.min(0.05, (agora - ultimo) / 1000);
      ultimo = agora;
      const tempoJogo = (agora - st.tempoInicio) / 1000;

      // NÍVEL: sobe a cada 18s (dificuldade = retenção + mais partidas = mais ads)
      const novoNivel = Math.min(8, Math.floor(tempoJogo / 18) + 1);
      if (novoNivel !== st.nivel) {
        st.nivel = novoNivel;
        setNivel(novoNivel);
        beep(1000, 0.12, 'sine', 0.12);
      }

      if (st.teclas.esq) st.playerX = Math.max(0.06, st.playerX - dt * 0.9);
      if (st.teclas.dir) st.playerX = Math.min(0.94, st.playerX + dt * 0.9);

      const multVel = 1 + (st.nivel - 1) * 0.14;
      const intervalo = Math.max(0.14, 0.55 - tempoJogo * 0.008 - st.nivel * 0.02);
      if (agora - st.ultimoSpawn > intervalo * 1000) {
        st.ultimoSpawn = agora;
        const roll = Math.random();
        // Mais boletos conforme nível sobe
        const chanceBoleto = Math.min(0.55, 0.4 + st.nivel * 0.02);
        const chanceGold = 0.12;
        let tipo: ItemTipo = 'pix';
        if (roll < chanceBoleto) tipo = 'boleto';
        else if (roll < chanceBoleto + chanceGold) tipo = 'gold';
        else tipo = 'pix';
        st.itens.push({
          x: Math.random() * 0.88 + 0.06,
          y: -0.05,
          vy: (0.35 + Math.random() * 0.25 + tempoJogo * 0.006) * multVel * (tipo === 'gold' ? 1.2 : 1),
          vx: (Math.random() - 0.5) * (0.05 + st.nivel * 0.008),
          tipo,
          r: tipo === 'gold' ? 0.035 : 0.032,
          rot: Math.random() * Math.PI,
        });
      }

      const playerY = 0.88;
      const px = st.playerX;
      for (let i = st.itens.length - 1; i >= 0; i--) {
        const it = st.itens[i];
        it.y += it.vy * dt;
        it.x += it.vx * dt;
        it.rot += dt * 2;

        const dx = Math.abs(it.x - px);
        const dy = Math.abs(it.y - playerY);
        if (dx < 0.07 && dy < 0.06) {
          st.itens.splice(i, 1);
          if (it.tipo === 'pix') {
            st.combo += 1;
            const ganho = 10 + Math.min(50, st.combo * 2) + (st.nivel - 1) * 2;
            st.pontos += ganho;
            somPix(st.combo);
          } else if (it.tipo === 'gold') {
            st.combo += 2;
            st.pontos += 50;
            somGold();
            if (st.vidas < 3 && Math.random() < 0.2) st.vidas += 1;
          } else {
            st.combo = 0;
            st.vidas -= 1;
            somDano();
            setFlashDano(true);
            setTimeout(() => setFlashDano(false), 160);
            if (st.vidas <= 0) {
              setPontos(st.pontos);
              setVidas(0);
              finalizarJogo();
              return;
            }
          }
          setPontos(st.pontos);
          setVidas(st.vidas);
          setCombo(st.combo);
          continue;
        }
        if (it.y > 1.08) {
          st.itens.splice(i, 1);
          if (it.tipo === 'pix') {
            st.combo = 0;
            setCombo(0);
          }
        }
      }

      // ---- DESENHO ----
      ctx.clearRect(0, 0, largura, altura);
      const mapaAtual = MAPAS.find((m) => m.id === mapaRef.current) || MAPAS[0];
      const grad = ctx.createLinearGradient(0, 0, 0, altura);
      grad.addColorStop(0, mapaAtual.c1);
      grad.addColorStop(1, mapaAtual.c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, largura, altura);

      const W = largura;
      const toPX = (nx: number) => nx * W;
      const toPY = (ny: number) => ny * altura;

      for (const it of st.itens) {
        const x = toPX(it.x);
        const y = toPY(it.y);
        const r = it.r * W;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(it.rot) * 0.3);
        if (it.tipo === 'pix') {
          ctx.fillStyle = '#00e676';
          roundRect(ctx, -r, -r * 0.7, r * 2, r * 1.4, 6);
          ctx.fill();
          ctx.fillStyle = '#00331a';
          ctx.font = `bold ${Math.max(11, r * 0.9)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('PIX', 0, 1);
        } else if (it.tipo === 'gold') {
          ctx.fillStyle = '#ffd600';
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4a3200';
          ctx.font = `bold ${Math.max(12, r)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', 0, 1);
        } else {
          ctx.fillStyle = '#ff3b3b';
          roundRect(ctx, -r, -r * 0.75, r * 2, r * 1.5, 3);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.fillRect(-r + 3, -r * 0.75 + 4, r * 2 - 6, 3);
          ctx.fillStyle = '#fff';
          ctx.font = `bold ${Math.max(9, r * 0.55)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.fillText('BOLETO', 0, r * 0.35);
        }
        ctx.restore();
      }

      const pxx = toPX(px);
      const pyy = toPY(playerY);
      const skinAtual = SKINS.find((s) => s.id === skinRef.current) || SKINS[0];
      ctx.font = `${Math.max(28, W * 0.09)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(skinAtual.emoji, pxx, pyy);

      ctx.font = '16px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('❤️'.repeat(Math.max(0, st.vidas)) || '💀', 10, 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd600';
      ctx.fillText(`NV ${st.nivel}`, largura - 10, 22);
      ctx.fillStyle = '#fff';

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('touchmove', onTouchMove);
    };
  }, [fase, finalizarJogo, beep, somPix, somGold, somDano]);

  const compartilhar = useCallback(() => {
    somClick();
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const texto = `🚨 Fugi dos boletos e fiz ${pontos} pontos (NV ${nivel}) no BOLETO RUN! Duvido você bater. Jogue grátis: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank');
  }, [pontos, nivel, somClick]);

  const reviverComAnuncio = useCallback(() => {
    setVendoRewarded(true);
    setContagemAd(5);
    const iv = setInterval(() => {
      setContagemAd((c) => {
        if (c <= 1) {
          clearInterval(iv);
          const st = estadoRef.current;
          st.vidas = 1;
          st.gameOver = false;
          setVidas(1);
          setPodeReviver(false);
          setVendoRewarded(false);
          setFase('jogando');
          st.tempoInicio = performance.now() - 10000;
          st.itens = st.itens.filter((i) => i.tipo !== 'boleto');
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0e14] text-white flex flex-col items-center">
      {!semAds && (
      <div className="w-full max-w-md px-3 pt-3">
        {ADSENSE_CLIENT ? (
          <ins
            className="adsbygoogle block text-center"
            style={{ display: 'block', minHeight: 90 }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={ADSENSE_SLOT_BANNER}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        ) : (
          <div className="w-full h-[72px] rounded-lg border border-dashed border-zinc-700 bg-zinc-900/60 flex items-center justify-center text-xs text-zinc-400">
            ESPAÇO ANÚNCIO TOPO — aqui entra seu AdSense e gera R$ por visualização
          </div>
        )}
      </div>
      )}
      {semAds && (
        <div className="w-full max-w-md px-3 pt-3">
          <div className="w-full h-[36px] rounded-lg bg-yellow-400/10 border border-yellow-400/40 flex items-center justify-center text-xs text-yellow-300 font-bold">
            👑 SEM ADS ATIVO — obrigado por apoiar!
          </div>
        </div>
      )}

      <div className="w-full max-w-md px-3 py-3 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-black text-lg tracking-tight">
            BOLETO RUN <span className="text-green-400">PIX</span>
          </h1>
          <div className="flex items-center gap-1">
            <Link href="/torneio" className="text-xs bg-yellow-400 text-black font-black rounded-lg px-2 py-1">🏆 TORNEIO</Link>
            <button onClick={() => setLojaAberta(true)} className="text-xs bg-purple-600 font-black rounded-lg px-2 py-1">🛒 LOJA</button>
            <button onClick={alternarSom} className="text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1" title="Ligar/desligar som">
              {somLigado ? '🔊' : '🔇'}
            </button>
            <div className="text-sm text-zinc-300">🏆 <b>{Math.max(recorde, pontos)}</b></div>
          </div>
        </div>

        <div className="flex gap-2 text-sm mb-2">
          <div className="flex-1 bg-zinc-900 rounded-lg px-3 py-2 border border-zinc-800">
            Pontos <b className="text-green-400">{pontos}</b>
          </div>
          <div className="flex-1 bg-zinc-900 rounded-lg px-3 py-2 border border-zinc-800">
            Combo <b className="text-yellow-300">x{combo}</b>
          </div>
          <div className="flex-1 bg-zinc-900 rounded-lg px-3 py-2 border border-zinc-800">
            NV <b className="text-purple-300">{nivel}</b> • <b>{'❤️'.repeat(Math.max(0, vidas)) || '—'}</b>
          </div>
        </div>

        <div className="relative w-full overflow-hidden rounded-xl border border-zinc-800 bg-black"
          style={{ height: '56vh', minHeight: 360, touchAction: 'none' }}>
          <canvas ref={canvasRef} className="w-full h-full block" style={{ touchAction: 'none' }} />
          {flashDano && <div className="absolute inset-0 bg-red-600/30 pointer-events-none" />}

          {fase === 'menu' && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
              <div className="text-5xl mb-2">👛💨</div>
              <h2 className="text-2xl font-black mb-1">FUJA DOS BOLETOS</h2>
              <p className="text-sm text-zinc-300 mb-3">
                Arraste o dedo ou use ← →<br />
                Verde <b className="text-green-400">PIX = +pontos</b> • Vermelho <b className="text-red-400">BOLETO = -1 vida</b> • Dourado <b className="text-yellow-300">$ = bônus</b><br />
                A cada 18s o nível sobe e fica mais rápido!
              </p>
              <button onClick={iniciarJogo} className="bg-green-500 hover:bg-green-400 text-black font-black px-8 py-3 rounded-xl text-lg active:scale-95">
                ▶ JOGAR GRÁTIS
              </button>
              {ranking.length > 0 && (
                <div className="w-full mt-4 bg-zinc-900/80 border border-zinc-800 rounded-xl p-3 text-left">
                  <p className="text-xs font-bold text-yellow-300 mb-1">🏆 RANKING LOCAL (top 5)</p>
                  {ranking.slice(0, 5).map((r, i) => (
                    <p key={i} className="text-xs text-zinc-300">{i + 1}. {r.nome} — <b className="text-white">{r.pontos}</b></p>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-zinc-500 mt-2">🔊 com som • recorde salvo no celular</p>
            </div>
          )}

          {fase === 'gameover' && !mostrarInterstitial && !vendoRewarded && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center overflow-y-auto">
              <div className="text-4xl">💸</div>
              <h2 className="text-2xl font-black mt-1">BOLETO TE PEGOU!</h2>
              <p className="mt-1 text-zinc-300">Você fez <b className="text-green-400 text-xl">{pontos}</b> pts • NV {nivel}</p>
              {pontos >= recorde && pontos > 0 && <p className="text-yellow-300 text-sm font-bold mt-1">🏆 NOVO RECORDE!</p>}

              {qualificadoRanking ? (
                <div className="w-full mt-3 bg-zinc-900 border border-yellow-500/40 rounded-xl p-3">
                  <p className="text-xs font-bold text-yellow-300">Você entrou no TOP 10! Salve seu nome:</p>
                  <div className="flex gap-2 mt-2">
                    <input
                      value={nomeJogador}
                      onChange={(e) => setNomeJogador(e.target.value.toUpperCase().slice(0, 16))}
                      placeholder="SEU NOME"
                      className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm font-bold tracking-wider"
                    />
                    <button onClick={salvarNoRanking} className="bg-yellow-400 text-black font-black px-4 py-2 rounded-lg text-sm">SALVAR</button>
                  </div>
                </div>
              ) : null}

              {ranking.length > 0 && (
                <div className="w-full mt-2 bg-zinc-900/70 border border-zinc-800 rounded-xl p-2 text-left max-h-24 overflow-y-auto">
                  {ranking.slice(0, 5).map((r, i) => (
                    <p key={i} className="text-xs text-zinc-300">{i + 1}. {r.nome} — <b>{r.pontos}</b></p>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2 w-full mt-3">
                {podeReviver && (
                  <button onClick={reviverComAnuncio} className="bg-yellow-400 text-black font-black px-4 py-3 rounded-xl active:scale-95">
                    📺 Ver anúncio e REVIVER (1 vida)
                  </button>
                )}
                <button onClick={iniciarJogo} className="bg-green-500 text-black font-black px-4 py-3 rounded-xl active:scale-95">
                  🔁 SÓ MAIS UMA
                </button>
                <button onClick={compartilhar} className="bg-[#25D366] text-black font-bold px-4 py-2.5 rounded-xl active:scale-95">
                  Desafiar no WhatsApp
                </button>
              </div>
            </div>
          )}

          {mostrarInterstitial && (
            <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center border-4 border-yellow-400">
              <p className="text-xs text-zinc-400 mb-1">ANÚNCIO — é aqui que entra o dinheiro</p>
              <div className="text-3xl font-black">📢 SUA RENDA AQUI</div>
              <p className="text-sm text-zinc-300 mt-2">Interstitial a cada 3 partidas.<br />Com 10 mil partidas/dia = ~R$30-80/dia.</p>
              <p className="mt-3 text-yellow-300 font-bold">Fechando em {contagemAd}s...</p>
              <button disabled={contagemAd > 0} onClick={() => setMostrarInterstitial(false)} className="mt-3 px-6 py-2.5 rounded-xl font-bold bg-white text-black disabled:opacity-40">
                {contagemAd > 0 ? `Aguarde ${contagemAd}` : 'Fechar anúncio ✕'}
              </button>
            </div>
          )}

          {vendoRewarded && (
            <div className="absolute inset-0 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-xs text-zinc-400">ANÚNCIO COM RECOMPENSA (vale 3-5x mais)</p>
              <div className="text-4xl mt-2">📺💰</div>
              <p className="font-bold mt-2">Assistindo anúncio... {contagemAd}s</p>
              <div className="w-full h-2 bg-zinc-800 rounded mt-3 overflow-hidden">
                <div className="h-full bg-green-500 transition-all" style={{ width: `${((5 - contagemAd) / 5) * 100}%` }} />
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-zinc-500 mt-2 text-center">
          Nível sobe a cada 18s • combo dá mais pontos • arraste o dedo ou use ← →. Compartilhe = mais plays = mais R$.
        </p>

        <div className="flex gap-2 mt-2">
          <button onClick={() => setLojaAberta(true)} className="flex-1 bg-purple-600 font-black py-2.5 rounded-xl text-sm">🛒 LOJA: skins, mapas, sem ads</button>
          <Link href="/torneio" className="flex-1 text-center bg-yellow-400 text-black font-black py-2.5 rounded-xl text-sm">🏆 TORNEIO R$15</Link>
        </div>

        <div className="mt-2">
          {!semAds && !ADSENSE_CLIENT && (
            <div className="w-full h-[64px] rounded-lg border border-dashed border-zinc-700 bg-zinc-900/60 flex items-center justify-center text-xs text-zinc-400">
              ESPAÇO ANÚNCIO FUNDO — 2º slot de renda
            </div>
          )}
        </div>

        {lojaAberta && (
          <div className="fixed inset-0 z-50 bg-black/90 flex justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-2xl p-4 h-fit">
              <div className="flex justify-between items-center">
                <h2 className="font-black text-lg">🛒 LOJA BOLETO RUN</h2>
                <button onClick={() => setLojaAberta(false)} className="bg-zinc-800 px-3 py-1 rounded-lg">✕</button>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">Pix pra nazilaia38@gmail.com • manda comprovante no WhatsApp • recebe código na hora. Sem login, sem taxa.</p>

              <p className="font-bold text-sm mt-3">Carteiras (skin)</p>
              {SKINS.map((s) => (
                <div key={s.id} className="flex items-center justify-between bg-black/40 border border-zinc-800 rounded-xl px-3 py-2 mt-1 text-sm">
                  <span>{s.emoji} {s.nome} • {s.preco} {skin === s.id && <b className="text-green-400">✓ usando</b>}</span>
                  {s.codigo === '' ? (
                    <button onClick={() => { setSkin(s.id); localStorage.setItem('boleto-run-skin', s.id); }} className="bg-zinc-700 px-3 py-1 rounded-lg font-bold">USAR</button>
                  ) : (
                    <button onClick={() => { setSkin(s.id); localStorage.setItem('boleto-run-skin', s.id); setMsgLoja(`Selecionada ${s.nome} — precisa do código pra manter após recarregar.`); }} className="bg-purple-600 px-3 py-1 rounded-lg font-bold">VER</button>
                  )}
                </div>
              ))}

              <p className="font-bold text-sm mt-3">Mapas</p>
              {MAPAS.map((m) => (
                <div key={m.id} className="flex items-center justify-between bg-black/40 border border-zinc-800 rounded-xl px-3 py-2 mt-1 text-sm">
                  <span>{m.nome} • {m.preco} {mapa === m.id && <b className="text-green-400">✓ usando</b>}</span>
                  <button onClick={() => { setMapa(m.id); localStorage.setItem('boleto-run-mapa', m.id); }} className="bg-zinc-700 px-3 py-1 rounded-lg font-bold">USAR</button>
                </div>
              ))}

              <div className="mt-3 bg-yellow-400/10 border border-yellow-400/40 rounded-xl p-3">
                <p className="font-black text-yellow-300 text-sm">👑 REMOVER ADS — R$9,90 vitalício</p>
                <p className="text-[11px] text-zinc-300">Some topo + fundo + interstitial. {semAds ? '✅ ATIVO' : 'Código: NOADS-VITALICIO (teste) — troque por venda real via Pix.'}</p>
              </div>

              <p className="font-bold text-sm mt-3">Tenho código</p>
              <div className="flex gap-2 mt-1">
                <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="EX: OURO-4X8K" className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm font-bold" />
                <button onClick={desbloquearCodigo} className="bg-green-500 text-black font-black px-4 rounded-lg">OK</button>
              </div>
              {msgLoja && <p className="text-xs mt-2 text-yellow-300">{msgLoja}</p>}
              <p className="text-[11px] text-zinc-500 mt-2">Códigos demo: OURO-4X8K, NINJA-9Q2M, REI-7Z3P, NEON-2W5T, SPACE-8K1N, NOADS-VITALICIO. Troque por códigos únicos por cliente quando vender.</p>
            </div>
          </div>
        )}

        {/* Rodapé obrigatório pro AdSense aprovar */}
        <footer className="mt-3 pb-4 flex items-center justify-center gap-2 text-[11px] text-zinc-500 flex-wrap">
          <Link href="/sobre" className="hover:underline">Sobre</Link>
          <span>•</span>
          <Link href="/privacidade" className="hover:underline">Privacidade</Link>
          <span>•</span>
          <Link href="/contato" className="hover:underline">Contato</Link>
          <span>•</span>
          <Link href="/torneio" className="hover:underline text-yellow-300">Torneio</Link>
          <span>•</span>
          <Link href="/regulamento" className="hover:underline">Regulamento</Link>
          <span>•</span>
          <span>Feito no Brasil 🇧🇷</span>
        </footer>
      </div>
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
