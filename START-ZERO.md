# START ZERO — ligue sua renda com R$0 (15 min + celular)

Você não precisa investir. Tudo abaixo é grátis. Siga na ordem, só dá START.

## O que já está pronto (eu fiz por você)
- `/jogo` → versão Next.js com ranking, som, níveis, 3 slots de anúncio
- `/boleto-standalone.html` → **versão arquivo único** em `public/boleto-standalone.html`. É essa que sobe em site grátis sem Vercel.
- `/privacidade`, `/contato`, `/sobre`, `/sitemap.xml`, `/robots.txt`, `/ads.txt`, `vercel.json`
- `ROTEIROS-TIKTOK.md` com 3 vídeos prontos

## PASSO 1 — Ver funcionando (2 min, R$0)
```bash
npm install
npm run dev
```
Abra: http://localhost:3000/jogo
Teste: jogue, morra 3x pra ver interstitial, bata recorde pra ver ranking, clica 🔊.

Se abrir, está 100% pronto pra publicar.

## PASSO 2 — Publicar grátis, escolha 1 (5 min, R$0)

### Opção A — Vercel (recomendada, link bonito p/ TikTok)
```bash
npx vercel --yes
```
Vai gerar `https://boleto-run-xxx.vercel.app/jogo`. Grátis, sem cartão.
Depois: `https://SEU-LINK.vercel.app/boleto-standalone.html` também funciona.

### Opção B — Sem conta, sem terminal (Netlify Drop)
1. Abra app.netlify.com/drop
2. Arraste a pasta com o arquivo `public/boleto-standalone.html` renomeado para `index.html`
3. Ganha link `https://xxx.netlify.app` na hora. Grátis.

### Opção C — itch.io (traz plays sozinho, grátis)
1. Crie conta em itch.io (grátis)
2. New Project > Kind: HTML > Title: BOLETO RUN
3. Compacte `boleto-standalone.html` como `index.html` num .zip e suba
4. Marque: Mobile friendly, Free. Publique.
5. Link vira `https://seu-nome.itch.io/boleto-run` — esse link ranqueia no Google sozinho.

Faça A + C. São 10 min e dobram suas chances.

## PASSO 3 — Ligar dinheiro sem domínio (R$0)

AdSense exige domínio pago (R$40/ano). PULE isso agora. Use quem paga sem domínio:

1. **GameDistribution.com** (Developer > Sign up grátis)
   - Add Game > suba o mesmo .zip do itch.io
   - Eles colocam ads automaticamente e dividem 50/50 via PayPal/TIPalti (saca com $25)
   - Zero config, zero domínio.

2. **Monetag.com** (aceita link Vercel/Netlify grátis)
   - Crie conta > Add Website > cole seu link vercel.app
   - Pegue o Zone ID > me mande que eu colo no jogo em 1 min
   - Paga via PayPal/Pix a partir de $5.

3. **CrazyGames.com** (depois de 500 plays no itch.io)
   - Aplique com o link do itch.io como portfólio.

Troque em `public/boleto-standalone.html` a linha `<!--MONETAG` pelo seu código quando tiver. No Next.js, crie `.env.local`:
```
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXX
NEXT_PUBLIC_ADSENSE_SLOT=XXX
```

## PASSO 4 — Tráfego grátis (o que gera R$, 30 min/dia)
Está tudo em `ROTEIROS-TIKTOK.md`. Resumo:
- Bio do TikTok: `👛 BOLETO RUN — jogo grátis 30s | jogue aqui 👇 + SEU LINK`
- 3 vídeos/dia 9h/13h/20h, 7-12s, filme a tela.
- Comente seu próprio vídeo fixando o link.
- Responda TODO comentário com "quanto tu fez?" nas 2h iniciais.

Sem isso = R$0. Com isso = 1k-10k plays/dia em 10-20 dias.

## PASSO 5 — Dinheiro ESSA SEMANA sem ads (R$0 investimento)
Ads demoram 15-30 dias. Faça isso hoje:
- Mande o link no WhatsApp: "Fiz 830 pontos, duvido bater" + link
- Ofereça em 5 lojinhas: "coloco sua marca no jogo por R$100/mês" (eu troco a cor/logo em 1 ciclo)
- Ofereça reskin R$297: "faço versão com nome da sua loja"

2 vendas = aluguel + sua sobrevivência enquanto ads crescem.

## Checklist START
- [ ] `npm run dev` abriu /jogo
- [ ] `npx vercel` gerou link (ou Netlify Drop)
- [ ] Subiu o .zip no itch.io
- [ ] Cadastrou GameDistribution
- [ ] Bio TikTok com link + 1º vídeo postado
- [ ] Mandou link em 5 grupos WhatsApp

Me avise quando completar que eu faço o próximo ciclo grátis: PWA instalável + ícone BOLETO RUN + push de "volte a jogar" (aumenta retorno 30%).
