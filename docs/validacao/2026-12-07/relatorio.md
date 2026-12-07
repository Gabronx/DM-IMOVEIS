# Validação do site — 2026-12-07

Validação completa pela esteira (`/validar-site`), do PM à cibersegurança.
Branch `deborah-moreira` (commit `66089b3`), site no ar em `https://dm-imoveis.netlify.app`
(deploy de 07/12 com as variáveis do Supabase).

**Fora do escopo desta rodada:** fluxos logados do painel (precisam que a consultora ou o
desenvolvedor faça o login; o Claude não digita senha) e Lighthouse (não executado).

## Resumo

| Papel | ✅ | ⚠️ | ❌ | Bloqueia lançamento? |
|---|---|---|---|---|
| Gates (lint, tipos, build) | 3 | 0 | 0 | Não |
| Produto (PM) | 2 | 5 | 0 | Sim: textos legais e avaliações simuladas |
| Funcional (QA) | 8 | 2 | 0 | Não |
| Frontend | 5 | 1 | 0 | Não |
| Backend | 5 | 2 | 0 | Não |
| DevOps | 6 | 4 | 0 | Não |
| Cibersegurança | 10 | 3 | 0 | Não |

Nenhuma falha crítica. O banco está bem protegido para o visitante e o painel não abre sem login.
Os pontos que pedem ação são de **conteúdo** (antes de divulgar o site) e de **perda silenciosa de
contato** no formulário.

## Achados (do mais grave ao mais leve)

| # | Severidade | Papel | Achado | Evidência | Correção sugerida |
|---|---|---|---|---|---|
| 1 | Alta | PM | Termos de uso e política de privacidade são **modelos** não revisados. O site coleta dados pessoais (formulários), então a política precisa estar correta para a LGPD | `src/app/(site)/termos/page.tsx:12`, `privacidade/page.tsx:13` | Revisão jurídica antes de divulgar o site |
| 2 | Alta | PM | Avaliações da home são **simuladas** e aparecem como reais | `src/components/home/Avaliacoes.tsx:26` | Trocar por avaliações reais (Google) ou esconder a seção até ter |
| 3 | Média | Backend / QA | **Contato pode ser descartado sem aviso.** O antispam conta 3 s a partir de quando o formulário fica interativo, e isso só acontece no primeiro toque. Quem usa o preenchimento automático do navegador e envia em menos de 3 s vê "Recebemos o seu contato.", mas nada é gravado | Reproduzido no site no ar: o `inicio` foi gravado depois do clique em enviar e o lead não foi salvo (consulta no banco); `src/lib/leads.ts:128-132`, `src/components/imovel/FormInteresse.tsx:29-34` | Marcar o horário no servidor (campo assinado na renderização), ou, no caso de "rápido demais", responder "Confira os dados e envie de novo" em vez de sucesso falso |
| 4 | Média | PM / DevOps | A consultora **não é avisada** quando chega contato: nenhum e-mail ou webhook configurado (`RESEND_API_KEY`, `LEADS_EMAIL_PARA`, `LEADS_WEBHOOK_URL` ausentes no Netlify). Só descobre abrindo o painel | `src/lib/leads.ts:49-80`; variáveis do Netlify | Configurar Resend (e-mail) ou webhook para o WhatsApp |
| 5 | Média | PM | CRECI exibido é `CRECI/PR 12345-F`, sequência com cara de valor de exemplo. Imobiliária é obrigada a exibir o CRECI real | `src/content/site.ts:14`; print `evidencias/contato-celular-creci.jpg` | Confirmar o número com a Deborah |
| 6 | Média | DevOps | Supabase no plano gratuito: pausa após 7 dias sem acesso e **não faz backup**. Fotos e imóveis cadastrados pela cliente não têm cópia | ARQUITETURA §6/§7 | Backup periódico (dump do banco e cópia do bucket) e um acesso automático para evitar a pausa |
| 7 | Média | DevOps | Não há CI: lint, tipos e build só rodam na máquina local. Um push com erro só aparece no deploy do Netlify | sem `.github/workflows` | GitHub Actions com `npm ci && npm run check` em todo PR |
| 8 | Baixa | PM | Dados pendentes: e-mail de contato, bairro/CEP, domínio final, parceira da equipe | `src/content/site.ts:17,20,35`; `src/content/equipe.ts:32` | Coletar com a cliente |
| 9 | Baixa | Segurança | Sem Content-Security-Policy, e o cabeçalho `X-Powered-By: Next.js` revela a tecnologia | `curl -I` da home | `poweredByHeader: false` no `next.config.ts`; CSP em modo report-only primeiro |
| 10 | Baixa | Segurança | JSON-LD montado com `JSON.stringify` dentro de `<script>`: um título com `</script>` quebraria a página. Só a consultora logada escreve esses textos | `src/app/(site)/imovel/[slug]/page.tsx:399`, `src/app/(site)/page.tsx:200` | Escapar `<` como `<` |
| 11 | Baixa | Frontend | `/keystatic` abre em produção com um texto desatualizado ("editar textos, fotos e imóveis… ligar ao GitHub") | `src/app/keystatic/layout.tsx` | Em produção, devolver 404 ou redirecionar para `/painel` |
| 12 | Baixa | Backend | Dois cliques rápidos em "+" podem gerar o mesmo código `DMxxx` → erro de unicidade e tela de erro | `src/app/painel/acoes.ts` (`proximoCodigo`) | Repetir com o próximo código ao receber erro de unicidade, ou usar sequence no banco |
| 13 | Info | Frontend | Hero da home no celular não pôde ser conferido em print (painel do navegador oculto pausa animações). Pelo DOM, a foto carrega e o título está visível | consulta ao DOM | Conferir em um celular real |

## Detalhe por papel

### 1. Gates automáticos
| Gate | Resultado |
|---|---|
| `npm run lint` | ✅ 0 erros |
| `npm run typecheck` | ✅ 0 erros |
| `npm run build` | ✅ 32 páginas geradas |

### 2. Produto (PM)
- ✅ Personas e fluxos de ARQUITETURA §1 atendidos no site público (busca, listagem, imóvel, WhatsApp, formulários).
- ✅ `/alugar` sem imóveis mostra um estado vazio bem resolvido ("Novos imóveis para locação estão a caminho") com captação de interesse (`evidencias/alugar-vazio-desktop.jpg`).
- ⚠️ Achados 1, 2, 4, 5 e 8.

Inventário de `TODO`:

| Item | Arquivo | Bloqueia lançamento? |
|---|---|---|
| Termos e privacidade (modelo) | `termos/page.tsx`, `privacidade/page.tsx` | Sim |
| Avaliações simuladas | `Avaliacoes.tsx` | Sim |
| E-mail de contato | `site.ts:17` | Não |
| Bairro e CEP do endereço | `site.ts:20` | Não |
| Domínio final | `site.ts:35` | Não (antes de indexar no Google, sim) |
| Parceira da equipe | `equipe.ts:32` | Não |
| Legendas por foto na galeria | `Galeria.tsx:25` | Não |

### 3. Funcional (QA)
| Cenário | Resultado | Evidência |
|---|---|---|
| Páginas públicas respondem 200; inexistente responde 404 | ✅ | `curl` em 10 rotas |
| Listagem `/comprar` mostra os 12 publicados; filtro `quartos=4` retorna só o DM001 | ✅ | navegador |
| Página do imóvel: título, galeria (45 fotos), WhatsApp com o número oficial e o código do imóvel | ✅ | `wa.me/5541991626992?text=…cód. DM001` |
| Formulário de interesse com dados inválidos → erros por campo, valores mantidos | ✅ | `evidencias/form-interesse-validacao.jpg` |
| Formulário enviado rápido demais → sucesso falso, nada gravado | ⚠️ | achado 3 |
| Visitante não vê rascunho/vendido (API do banco com a chave pública) | ✅ | só `publicado` retornado |
| `/painel` e `/painel/contatos` sem sessão → redirecionam para o login com `volta` | ✅ | 307 |
| `/admin` → `/painel` | ✅ | 307 |
| Celular 375 px: sem rolagem horizontal (home, imóvel) | ✅ | `evidencias/imovel-celular-375.jpg` |
| Hero da home no celular | ⚠️ | achado 13 |
| Fluxos logados do painel (criar, publicar, vendido, destaque, excluir) | não executado | precisa de login |

### 4. Frontend
- ✅ Nenhum erro no console (home, comprar, alugar, imóvel).
- ✅ Todas as imagens com `alt`; nenhuma imagem quebrada.
- ✅ Fotos dos imóveis servidas pelo Supabase via `/_next/image`; nenhuma da EEmovel na home.
- ✅ Um único `h1` por página.
- ✅ Botão de compartilhar usa `wa.me/?text=` de propósito (compartilhar com outra pessoa).
- ⚠️ Achado 11. Lighthouse não executado nesta rodada.

### 5. Backend
- ✅ Todas as 8 actions do painel que mexem em dados chamam `exigirUsuario()` (as outras 2 são `entrar` e `sair`).
- ✅ Chave secreta só em arquivos `server-only`; o único importador de `supabase/admin` é `lib/leads.ts`.
- ✅ Validação de contato no servidor (nome, e-mail, telefone com DDD, consentimento) e limite de tamanho dos campos.
- ✅ Login devolve o destino e o navegador navega (correção do erro 500 já no ar).
- ✅ `volta` do login aceita só caminhos começando com `/painel` (sem open redirect).
- ⚠️ Achados 3 e 12.

### 6. DevOps
- ✅ Deploy de produção a partir de `deborah-moreira`, com as variáveis do Supabase aplicadas.
- ✅ Cabeçalhos: HSTS, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy.
- ✅ `robots.txt` bloqueando tudo (site ainda fora do Google, de propósito) e `sitemap.xml` com as 12 páginas de imóvel.
- ✅ Login do painel com `noindex, nofollow`.
- ✅ Badge do Netlify ausente.
- ✅ WhatsApp oficial (41) 99162-6992 em todo o site.
- ⚠️ Achados 4, 6 e 7; domínio próprio pendente.

### 7. Cibersegurança
| # | Item | Status | Evidência |
|---|---|---|---|
| S1 | Nenhum segredo no git | ✅ | `.env.local` ignorado |
| S2 | Chave secreta só no servidor | ✅ | nenhum valor de chave secreta no bundle `.next/static` (o texto `sb_secret_` encontrado é só uma checagem da biblioteca do Supabase) |
| S3 | Painel e actions protegidos | ✅ | 307 sem sessão; `exigirUsuario()` em todas as actions de dados |
| S4 | RLS | ✅ | com a chave pública: leitura de `leads` negada, `PATCH` em `imoveis` negado, inserção em `leads` negada (401), envio ao bucket negado (400), listagem do bucket vazia |
| S5 | Cadastro público desligado | ✅ | `auth/v1/settings`: `disable_signup: true` |
| S6 | Formulários: validação e anti-spam | ⚠️ | funciona, mas descarta contato real em envio rápido (achado 3); sem limite de taxa (P3) |
| S7 | Cabeçalhos de segurança | ✅ | `curl -I` |
| S8 | `/painel` fora do Google | ✅ | `noindex` + `robots.txt` |
| S9 | Upload restrito | ✅ | bucket só para imagens, 10 MB, escrita só autenticada |
| S10 | Chave secreta rotacionada | ⚠️ | a `SUPABASE_SECRET_KEY` foi colada em chat e ainda não foi trocada |
| P4 | CSP | ⚠️ | ausente (achado 9) |
| — | XSS | ✅ com ressalva | nenhum HTML de usuário renderizado cru; só o JSON-LD (achado 10) |
| — | Keystatic em produção | ✅ | API desligada (404); página informativa (achado 11) |

## Próximas histórias sugeridas

| ID sugerido | Título | Prioridade |
|---|---|---|
| DM-001 | Não descartar contato real no antispam por tempo | Alta |
| DM-002 | Aviso de novo contato por e-mail ou WhatsApp para a consultora | Alta |
| DM-003 | Termos e privacidade revisados + avaliações reais | Alta (depende da cliente/jurídico) |
| DM-004 | Rotacionar a chave secreta do Supabase | Alta (manual, 10 min) |
| DM-005 | Backup do Supabase e prevenção da pausa do plano gratuito | Média |
| DM-006 | CI no GitHub (`npm run check` em todo PR) | Média |
| DM-007 | Hardening: `poweredByHeader: false`, CSP report-only, escape do JSON-LD, Keystatic 404 | Baixa |
| DM-008 | Validação logada do painel (fluxos 3–8 de ARQUITETURA §10) + Lighthouse | Média |
