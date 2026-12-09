# Arquitetura — DM Consultoria Patrimonial

Documento autoritativo das decisões técnicas do site e do painel da DM. Os comandos da esteira
(`.claude/commands/`) consultam este arquivo. Quando o código e este documento divergirem, o código
é a verdade do momento e este documento deve ser corrigido no mesmo PR.

## 1. Produto e personas

| Persona | O que faz |
|---|---|
| **Visitante** (comprador/locatário) | Busca imóveis, filtra, vê a página do imóvel, chama no WhatsApp ou envia formulário de interesse |
| **Proprietário** | Usa "Anuncie seu imóvel" para pedir que a DM anuncie o imóvel dele |
| **Consultora** (Deborah, dona) | Entra no painel, cadastra/edita imóveis e fotos, publica, marca reservado/vendido, responde contatos |
| **Desenvolvedor** | Mantém textos fixos (Keystatic, só local), dados da empresa e da equipe no código |

Fluxo principal do visitante: home → busca/listagem (`/comprar`; a DM não aluga, `/alugar` redireciona) → `/imovel/[slug]` →
WhatsApp ou formulário → lead gravado no Supabase → aparece em `/painel/contatos`.

Fluxo principal da consultora: `/painel/entrar` → `/painel` (resumo, "+", cards com ações rápidas) →
`/painel/imoveis/[id]` (editor no visual da página pública + fotos) → "No site" → site atualizado.

## 2. Stack

| Camada | Tecnologia |
|---|---|
| Framework | **Next.js 16** (App Router, Turbopack, `cacheComponents`, `"use cache"` + `cacheTag`/`updateTag`, `proxy.ts` no lugar de middleware). Ler `node_modules/next/dist/docs/` antes de usar API nova — muda em relação ao Next 13–15 |
| UI | React 19, TypeScript, **Tailwind 4** (tokens em `@theme` no `src/app/globals.css`) |
| Dados | **Supabase** (Postgres + Auth + Storage), plano gratuito |
| Textos fixos | Keystatic (só em desenvolvimento local) — `content/` |
| Hospedagem | **Netlify** (adaptador OpenNext; Image CDN via `/_next/image`) |
| Qualidade hoje | `npm run lint` (ESLint), `npm run typecheck` (tsc), `npm run build`. `npm run check` roda os três, localmente e no **CI do GitHub Actions** (`.github/workflows/ci.yml`, todo push). **Ainda não existe suíte de testes automatizados** (unitário ou E2E) |

## 3. Organização do código

```
src/
  app/(site)/        páginas públicas (home, comprar, imovel/[slug], sobre, anuncie, contato, termos, privacidade)
  app/painel/        painel da consultora (entrar, início, imoveis/[id], contatos) + acoes.ts (server actions)
  app/acoes.ts       server actions públicas (formulários → leads)
  components/        por área: busca, form, home, imovel, layout, listagem, motion, painel, ui
  content/           site.ts (dados da empresa, WhatsApp), equipe.ts
  lib/               imoveis.ts (leitura pública com cache), leads.ts, filtros.ts, slug.ts, painel/dados.ts
  lib/supabase/      config, publico (anônimo), servidor (sessão via cookies), navegador, admin (chave secreta)
  proxy.ts           protege /painel/*
supabase/migrations/ SQL (tabelas, RLS, grants, bucket)
netlify/functions/   manter-ativo.mts (agendada, diária), limpar-contatos.mts (agendada, semanal)
scripts/             backup.mjs, conferir-backup.mjs, migrar-carteira-antiga.mjs
```

Regras:
- Lógica de dados no servidor (`lib/`, server actions). Componentes cliente só para interação.
- Código que usa `SUPABASE_SECRET_KEY` importa `server-only` e nunca vai para o navegador.
- Leitura pública passa por `lib/imoveis.ts` (cache `"use cache"` + tag `imoveis`); toda escrita do painel chama `updateTag("imoveis")`.
- Server action **não** chama `redirect()` para uma página pesada: devolve `{ destino }` e o cliente navega (redirect dentro da ação quebrava com 500 no Netlify).

## 4. Modelo de dados (Supabase)

| Tabela | Uso |
|---|---|
| `imoveis` | código `DMxxx`, slug, `status` (rascunho/publicado/reservado/vendido), finalidade (só venda), tipo, título, descrição, preço, condomínio, IPTU, bairro/cidade/UF, quartos, suítes, banheiros, vagas, áreas, andar, comodidades, CEP/rua/número e lat/lng (públicos: endereço completo no site), destaque |
| `fotos` | `imovel_id` (cascade), caminho no bucket, legenda, ordem |
| `leads` | origem, nome, e-mail, telefone, mensagem, `imovel_codigo`, extras, lido |

Storage: bucket público `imoveis` (imagens até 10 MB), caminho `<imovel_id>/<uuid>.webp`.
O envio de fotos sai direto do navegador (sessão da consultora). Apagar arquivos é feito no servidor
(`apagarArquivos` em `src/app/painel/acoes.ts`, chave secreta, depois de conferir o login): o Storage
exige permissão de leitura para apagar e a sessão da consultora não a tem.
Fotos são comprimidas no navegador (máx. 2400 px, WebP 0,85) e recebem a marca d'água (`src/lib/painel/foto.ts`) antes do envio.
HEIC e Apple ProRAW são convertidos antes, também no navegador (`src/lib/painel/formatosApple.ts`).
O bucket guarda só a versão com marca; as originais ficam com a consultora.

## 5. Autenticação e autorização

- Login por e-mail/senha no Supabase Auth (`/painel/entrar`). Só existe a conta da consultora.
- `proxy.ts` renova a sessão e redireciona quem não está logado para `/painel/entrar?volta=…`.
- Toda server action do painel começa com `exigirUsuario()`.
- RLS: anônimo lê só imóveis publicados e as fotos deles; usuário **autenticado** tem acesso total a imóveis, fotos, leads e ao bucket.
- Leads do site público são gravados pelo servidor com a chave secreta (anônimo não lê leads).

## 6. Variáveis de ambiente

| Nome | Onde | Observação |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | build + runtime | vai para o navegador; gravada no build |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | build + runtime | vai para o navegador; **não** marcar como secreta no Netlify (o scanner bloqueia o build) |
| `SUPABASE_SECRET_KEY` | só servidor | secreta; nunca em código cliente |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_INDEXAR` | opcionais | domínio final e liberação para o Google |

Sem as duas `NEXT_PUBLIC_SUPABASE_*` no build, o site cai no `src/data/imoveis.json` (fotos da
EEmovel) e o login do painel quebra com 500. Depois de mudar variável no Netlify, é preciso novo
deploy sem cache.

## 7. Branches e deploy

| Branch | Papel |
|---|---|
| `deborah-moreira` | versão da cliente — **produção** no Netlify (`dm-imoveis.netlify.app`) |
| `main` | modelo base para clonar o site para outro cliente |
| `feature/<id>-…`, `fix/<id>-…` | trabalho novo, partindo de `deborah-moreira` |

Netlify publica automaticamente cada push na branch de produção.

### Backup e pausa do Supabase

- `netlify/functions/manter-ativo.mts`: função agendada diária que consulta o Supabase, para o
  plano gratuito não pausar o projeto depois de 7 dias sem uso.
- `netlify/functions/limpar-contatos.mts`: toda segunda-feira apaga os contatos de quem não fala com
  a DM há mais de 2 anos (mesmo e-mail ou telefone com contato recente mantém tudo), como promete a
  política de privacidade. Usa a chave secreta. Log em Netlify → Logs → Functions → limpar-contatos.
- `npm run backup` / `npm run backup:conferir`: cópia das tabelas e das fotos em `backups/` (fora do
  git, tem dados pessoais). Detalhes e restauração em `docs/BACKUP.md`.

## 8. Checklist de segurança (S1–S10)

S1–S4 bloqueiam qualquer deploy.

| # | Requisito |
|---|---|
| S1 | Nenhum segredo no código ou no git (`.env.local` ignorado; chaves só em variável de ambiente) |
| S2 | `SUPABASE_SECRET_KEY` usada só em arquivo `server-only` |
| S3 | Toda server action do painel chama `exigirUsuario()`; `/painel/*` protegido pelo `proxy.ts` |
| S4 | RLS ativo em `imoveis`, `fotos`, `leads` e no bucket; anônimo não lê rascunhos nem leads |
| S5 | **Cadastro público desligado no Supabase Auth** (as políticas liberam qualquer usuário autenticado; se o signup estiver aberto, qualquer pessoa cria conta e ganha acesso total) |
| S6 | Formulários públicos com validação no servidor, limite de tamanho e anti-spam (`verificarSpam`: honeypot finge sucesso; envio rápido pede reenvio, nunca descarta) |
| S7 | Cabeçalhos de segurança (`next.config.ts`: nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy, **CSP ativa** só no build de produção, sem `X-Powered-By`). O que sair da lista é bloqueado e relatado em `/api/csp` (log das funções do Netlify: "Violação de CSP"). **Origem nova (vídeo, script, imagem, mapa, API) precisa entrar na lista `csp` do `next.config.ts` antes de ir ao ar** |
| S8 | `/painel` com `noindex` e bloqueado no `robots.ts` |
| S9 | Upload restrito a imagens e a 10 MB (bucket) |
| S10 | Chave secreta rotacionada sempre que for exposta (ex.: colada em chat) |

## 9. Gates de qualidade

| Critério | Mínimo |
|---|---|
| `npm run lint` | 0 erros |
| `npm run typecheck` | 0 erros |
| `npm run build` | passa |
| CI do GitHub Actions (último commit da branch) | verde antes de juntar à `deborah-moreira` |
| Validação manual/E2E dos fluxos críticos (§10) | todos passando, com evidência em `docs/stories/<ID>/evidencias/` |
| Lighthouse da home (mobile) | sem regressão em relação a `docs/auditoria-lighthouse.md` |

## 10. Fluxos críticos (regressão)

1. Home → busca → listagem filtrada → página do imóvel → botão de WhatsApp com mensagem do imóvel.
2. Formulário de interesse/contato/anuncie → lead aparece em `/painel/contatos` como "Novo".
3. Login no painel (certo e errado) → início do painel carrega.
4. "+" → rascunho criado → fotos enviadas → campos preenchidos → "No site" → imóvel aparece no site.
5. Card: Publicar → Reservar (fica no site com selo) → Marcar vendido (some do site) → "Voltar ao site" (reaparece).
6. Destaque ligado → aparece nos destaques da home.
7. Rascunho/vendido nunca aparece em `/comprar` nem na URL direta para anônimo.
8. Excluir imóvel → fotos removidas do Storage.
