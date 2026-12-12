# Deploy na Vercel — entrega para a empresa

## O que você precisa
- Conta no GitHub (grátis) e conta na Vercel (grátis, login com GitHub).
- Este repositório já está com `git init` + commit inicial feito nesta máquina.

## 1. Subir o código para o GitHub
```bash
# Crie um repositório VAZIO no github.com (sem README)
git remote add origin https://github.com/SEU-USUARIO/fleet-manager.git
git branch -M main
git push -u origin main
```

## 2. Importar na Vercel
1. vercel.com → **Add New → Project** → selecione o repositório `fleet-manager`.
2. Framework: **Next.js** (detectado sozinho). Não mude build/output.
3. **Environment Variables** (adicione estas):
   - `NEXT_PUBLIC_COMPANY_NAME` = nome da empresa (ex.: `Transportes Santa Rosa`)
   - `NEXT_PUBLIC_APP_NAME` = `Fleet Manager`
   - `NEXT_PUBLIC_APP_URL` = a URL que a Vercel gerar (ex.: `https://fleet-manager.vercel.app`) — pode ajustar depois do primeiro deploy.
   - IA / WhatsApp / OCR: **deixe vazio por enquanto** — o app usa o motor local inteligente sem custo.
4. **Deploy**. Em 2–5 min o link fica no ar com HTTPS (necessário p/ PWA, câmera e GPS no celular).

## 3. Configuração inicial (já com o link no ar)
1. Entre como `admin@fleet.local` → **Configurações → Segurança**: troque a senha de exclusão (`fleet123`).
2. **Configurações → geral → 🧹 Reiniciar dados de demonstração** (limpa os veículos/motoristas de exemplo).
3. Cadastre na ordem: **Motoristas → Veículos** (vincule o motorista fixo) → **Carretas** → **Depósitos** (Rastreamento, com o GPS ligado no local).
4. Teste o fluxo: gerente cria viagem → motorista vê no **Meu Painel**.

## 4. Celular
- Mesmo link da Vercel, no mesmo Wi-Fi não precisa mais estar — funciona de qualquer internet.
- Chrome → ⋮ → **Adicionar à tela inicial** (vira "app" instalável).

## ⚠️ Importante (fase atual: demo local)
- O login demo é simples de propósito (qualquer pessoa com o link entra). Combine o uso com a empresa.
- **Cada aparelho guarda seus próprios dados.** Para gerente no PC e motorista no celular verem os MESMOS dados, ligamos o banco na nuvem (Supabase) na **fase 2** — as chaves já estão previstas em `.env.example`, é só configurar e republicar.

## Atualizações futuras
```bash
# fez ajuste no código? suba e a Vercel republica sozinha:
git add -A && git commit -m "ajuste" && git push
```
