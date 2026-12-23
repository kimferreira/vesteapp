# Veste — Guarda-Roupas Virtual

App mobile (React Native + Expo SDK 58 + Expo Router) onde a usuária fotografa as próprias peças, cataloga tudo e monta looks provando as peças na própria foto de corpo inteiro. Interface em português, com fundo off-white quente `#FAF7F2`, roxo ameixa profundo e rosa suave.

## O que já está implementado (Versão 1)

- **Meu Guarda-Roupas**: saudação, busca, chips de categoria, filtros (cor, estação, ocasião, favoritas, "não uso há tempos"), grade de peças e atalho para a sugestão do dia com clima.
- **Nova Peça**: câmera ou galeria, remoção de fundo + classificação automática via backend de IA, confirmação/edição de nome, categoria, cor, estação, ocasiões, marca, tamanho e preço, além do **modo mutirão** para catalogar várias peças em sequência.
- **Criar Look (provador virtual)**: foto de corpo inteiro da usuária, filtro por ocasião, widget de clima, carrossel para trocar peça por peça (vestido, cima, baixo, calçado, bolsa, acessório), **Surpreenda-me**, geração com IA (uma peça por chamada, encadeada, com cache por combinação e cota mensal) e **Salvar look** (com opção de marcar uso no calendário).
- **Meus Looks + Calendário**: faixa da semana com miniaturas, grade de looks salvos com favoritos, planejamento de looks para datas futuras e estatísticas (% do guarda-roupas usado no mês e peças esquecidas).
- **Detalhe da Peça**: foto grande, dados, "combina com", histórico de uso, custo por uso e botão "Montar look com esta peça".
- **Perfil**: foto base do provador, nome, cidade, estilo, medidas opcionais, cota do plano e tutorial rápido.
- **Onboarding**: boas-vindas, foto de corpo inteiro e catalogação das primeiras peças.
- **Persistência local** com AsyncStorage, dados de demonstração prontos (15 peças ilustradas + 3 looks) e adaptador opcional para Supabase.

## Rodar

```bash
npm install
npx expo start
```

Use Expo Go no celular, `npm run web` para abrir no navegador, ou `npx @expo/agent-cli dev --android` / `--ios`.

## Supabase (login, fotos e dados)

O app já aponta para `https://nukbrrjyfleyyjketwhx.supabase.co` em `.env`. Para ativar:

1. No painel do Supabase, rode `supabase/schema.sql` no SQL Editor (cria as tabelas com RLS por usuária e o bucket público `fotos`).
2. Em **Authentication → Providers**, habilite **E-mail** (desative "Confirm email" se quiser login imediato sem confirmação por e-mail).
3. Copie a chave **anon / publishable** (Settings → API) para `EXPO_PUBLIC_SUPABASE_ANON_KEY` no `.env` e reinicie o Metro (`npx expo start -c`).

Com as duas variáveis preenchidas, a tela de login aparece ao abrir o app. O cadastro salva a sessão no dispositivo, as fotos de peças e da foto base vão para o bucket `fotos` em `<user-id>/...`, e peças, looks, combinações e calendário são sincronizados no Postgres (com exclusão remota do que foi apagado no app). Em **Perfil** aparecem o e-mail da conta, o status da sincronização e o botão de sair.

Sem a chave anon, o app segue em modo local (AsyncStorage) com os dados de demonstração.

## IA generativa (opcional)

1. Faça o deploy da Edge Function:
   ```bash
   supabase secrets set FAL_KEY=... GEMINI_API_KEY=...
   supabase functions deploy veste-ai --no-verify-jwt
   ```
2. Preencha `EXPO_PUBLIC_VESTES_AI_URL` no `.env`.

Sem essa URL, a classificação usa heurística pelo nome e o provador mostra a **prévia com as peças sobrepostas** na foto base (sem consumir cota de IA).

### Custos e limites

A cota do plano gratuito é de 5 montagens com IA por mês; Premium, 60. Combinações já geradas são reaproveitadas por cache, e a prévia sem IA vem antes da geração final — conforme o estudo de custos do documento de estrutura. Confirme modelos e preços vigentes dos providers (fal.ai / Photoroom) antes de cobrar.

## Estrutura

```
src/app/            rotas Expo Router (telas)
src/components/     componentes de UI e cartões
src/context/        estado global + persistência
src/data/           dados de demonstração
src/lib/            IA, clima, estatísticas, datas, Supabase, storage
src/theme/          tokens de cores, tipografia e espaçamento
src/types/          modelos de dados
assets/demo/        ilustrações PNG geradas por scripts/generate-assets.mjs
supabase/           schema SQL e Edge Function veste-ai
```
