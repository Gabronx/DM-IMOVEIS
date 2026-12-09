# Validação do site — 2026-12-08

Revisão de nível Staff antes da apresentação à cliente: do produto (PM/QA) à cibersegurança, com foco em
**bugs e pontos fracos que um atacante poderia explorar**. Alvo: produção (`https://dm-imoveis.netlify.app`,
build `5971613`) e o código da branch `deborah-moreira`.
Nova revisão prevista depois da reunião e do deploy de 2026-12-09.

Evidências: `evidencias/comandos.md` (saídas de `curl`/Supabase, sem chaves) e `evidencias/lighthouse-*-mobile.json`.

## Resumo

| Papel | ✅ | ⚠️ | ❌ | Bloqueia lançamento? |
|---|---|---|---|---|
| Gates (QA) | 3 | 0 | 0 | Não |
| Produto (PM) | 4 | 3 | 0 | Sim: termos/privacidade sem revisão jurídica (DM-003, decisão da cliente) |
| Funcional (QA) | 6 | 2 | 0 | Não |
| Frontend | 5 | 3 | 0 | Não |
| Backend | 5 | 3 | 0 | Não |
| DevOps | 6 | 3 | 0 | Não |
| Cibersegurança | 11 | 4 | 1 | Sim: limite de envios nos formulários antes de ligar o aviso por Gmail (achado 1) |

Nenhum item de S1–S4 falhou: **não há bloqueio para a apresentação**. Os bloqueios acima valem para o
lançamento no domínio (DM-012).

## Achados (do mais grave ao mais leve)

| # | Severidade | Papel | Achado | Evidência | Correção sugerida |
|---|---|---|---|---|---|
| 1 | **Alta** | Segurança / Backend | **Formulários públicos sem limite de envios (P3).** O antispam é só o campo invisível + 3 s de espera; um robô simples passa pelos dois. Cada envio grava um contato e, com a DM-002 ligada, manda um e-mail **pela conta Gmail da DM** (limite do Google: 500/dia). Um ataque enche o painel de lixo, esgota a cota (avisos reais deixam de sair) e pode fazer o Google bloquear o envio da conta dela | `src/app/acoes.ts:19-113` (nenhum limite); `src/lib/leads.ts:165-170` (`verificarSpam`); `src/lib/leads.ts:124` (um e-mail por envio) | Limite por IP (ex.: 5 envios/hora, contado no Supabase com o IP em hash) e teto de e-mails por hora; acima disso grava sem e-mail. Fazer **antes** de cadastrar a senha do Gmail ou logo depois |
| 2 | Média | Backend / Segurança | **Nome, e-mail e telefone sem limite de tamanho.** Só mensagem/observações são cortadas (2.000). Um envio pode gravar ~1 MB em cada campo (limite padrão das server actions) e repetir isso no e-mail e no painel | `src/lib/leads.ts:143-145` | Cortar (`nome` 120, `email` 160, `telefone` 30) e `check (char_length(...))` nas colunas de `leads` |
| 3 | Média | Segurança | **A API pública do Supabase mostra imóveis vendidos/alugados** (todos os campos: preço, endereço, coordenadas) e as fotos deles. O site esconde (URL direta dá 404, fora do sitemap e da listagem), mas qualquer um com a chave pública, que está no navegador, consulta direto. A arquitetura (§5) diz "anônimo lê só publicados" | `supabase/migrations/0001_inicial.sql:99-100` e `109-113` (`status in ('publicado','vendido','alugado')`); `evidencias/comandos.md` (DM015 vendido, preço 1.000.000 lido sem login) | Nova migração: políticas públicas só com `status = 'publicado'` (o site já filtra assim em `src/lib/imoveis.ts:103`) |
| 4 | Média | DevOps / Segurança | **Repositório do GitHub público.** Código, histórico, relatórios de segurança (este incluído) e documentos da empresa ficam abertos; facilita o reconhecimento de um atacante e expõe o "modelo base" (`main`) | `api.github.com/repos/Gabronx/DM-IMOVEIS` responde 200 sem login (`evidencias/comandos.md`) | Tornar o repositório privado (o Netlify continua publicando; o CI do GitHub Actions continua funcionando) |
| 5 | Média | Segurança | **Login do painel só com senha (P5).** Quem entra tem acesso total a imóveis, fotos e contatos (dados pessoais de clientes). Não há segundo fator, e as tentativas passam pela server action, então o limite por IP do Supabase vê o IP do Netlify, não o do atacante | `src/app/painel/acoes.ts:22-38`; RLS `for all to authenticated using (true)` em `0001_inicial.sql:104-123` | Ligar MFA (app autenticador) no Supabase para as contas do painel e exigir senha forte; opcional: limite de tentativas por e-mail na action |
| 6 | Média | Frontend | **Desempenho no celular da home caiu**: 84 (LCP 4,2 s) contra 90 na auditoria de 25/11. Imóvel: 92 (LCP 3,2 s), sem regressão | `evidencias/lighthouse-home-mobile.json`; `docs/auditoria-lighthouse.md` | Investigar a foto do banner/hero no celular (LCP); medir 3× no mesmo ambiente antes de concluir |
| 7 | Baixa | Backend | **Excluir imóvel apaga as fotos antes do registro e ignora erro** do `delete`: se a exclusão falhar, o imóvel continua no site sem fotos. "Marcar como lido" e "Apagar contato" também ignoram erro (a tela mostra sucesso) | `src/app/painel/acoes.ts:143-150` e `214-223` | Apagar o registro primeiro e só então os arquivos; devolver erro ao painel nas três ações |
| 8 | Baixa | Segurança / DevOps | **Otimizador de imagens aceita qualquer projeto Supabase** (`*.supabase.co`): terceiros podem usar o site (e a cota do Netlify) para redimensionar imagens de outros projetos | `next.config.ts:42` | Trocar o curinga pelo host exato do projeto |
| 9 | Baixa | Segurança | **Qualquer conta do painel pode tudo (P1).** O cadastro público está desligado (✅), mas quando a Nicole ganhar conta, ela terá os mesmos poderes da dona (apagar imóveis e contatos) | `disable_signup: true` em `evidencias/comandos.md`; `0001_inicial.sql:104-123` | Decisão de produto: se a Nicole não deve apagar, criar papel "consultora" com políticas próprias |
| 10 | Baixa | Frontend / SEO | **Título principal da home lido como "O seu novo lar estáa um clique de distância!"** (sem espaço entre as duas linhas) por leitores de tela e pelo Google | árvore de acessibilidade da home (heading "O seu novo lar estáa um clique de distância!") | Espaço (ou `{" "}`) entre os dois `span` do `h1` |
| 11 | Baixa | Frontend / SEO | Home sem `<link rel="canonical">` (as outras páginas têm) | leitura do HTML das 9 páginas públicas | `alternates.canonical: "/"` na metadata da home |
| 12 | Baixa | DevOps | **Último backup em 07/12**, antes dos dados reais de hoje; não há alerta se o site cair ou se a função agendada falhar | `backups/2026-12-07_1101` | Rodar `npm run backup` antes da apresentação; monitor gratuito de disponibilidade (ex.: UptimeRobot) para o site |
| 13 | Baixa | PM | **Comentários TODO desatualizados**: "avaliações SIMULADAS" (são reais, decisão de 07/12) e "legendas por foto quando o CMS fornecer" (o painel já tem legendas) | `src/components/home/Avaliacoes.tsx:26`; `src/components/imovel/Galeria.tsx:25` | Atualizar os comentários |
| 14 | Baixa | Segurança | 1 vulnerabilidade baixa em dependência (`minimatch` dentro do `@keystatic/core`) | `npm audit --omit=dev` | `npm audit fix` numa história de manutenção |
| 15 | Info | PM | Dados de teste no ar: imóvel "DM-015 TESTE" (vendido) e 2 contatos de teste ("Gabriel" 05/12 e "Fabio Gabriel" 08/12) | painel → Contatos; API (DM015) | Apagar após a apresentação (decisão do usuário: a Deborah apaga o DM015 para aprender) |

## Detalhe por papel

### 1. Gates
| Gate | Resultado |
|---|---|
| `npm run lint` | ✅ 0 erros |
| `npm run typecheck` | ✅ 0 erros |
| `npm run build` | ✅ passa |
| CI (último commit `5971613`) | ✅ verde (run 48125579023) |

### 2. Produto (PM)
- ✅ Fluxo do visitante (§1): home → busca → listagem → imóvel → WhatsApp com a mensagem do imóvel (código, título e link).
- ✅ Dados reais da empresa no ar (DM-010); aviso por e-mail pronto, aguardando a senha do Gmail (DM-002).
- ✅ Painel no celular sem estouro de largura (corrigido hoje, `5971613`).
- ✅ Retenção de contatos automática (DM-011).
- ⚠️ `TODO` no código:

| TODO | Classificação |
|---|---|
| `privacidade/page.tsx:13`, `termos/page.tsx:12`: "MODELO — revisar com assessoria jurídica" | **Bloqueia lançamento** (DM-003; decisão da cliente) |
| `site.ts:40`: domínio final | Bloqueia lançamento (DM-012, já planejada) |
| `Avaliacoes.tsx:26`, `Galeria.tsx:25` | Pode esperar: comentários desatualizados (achado 13) |
| `site.ts:5` | Comentário genérico, sem pendência |

- ⚠️ Lacunas para a cliente usar sozinha: contas do painel dela e da Nicole ainda não existem; sem MFA (achado 5).
- ⚠️ `/alugar` está vazio (nenhum imóvel para alugar). Mostra o estado vazio corretamente, mas fica estranho na apresentação se ela não tiver imóveis de aluguel.

### 3. Funcional (QA)
Testes no site no ar, celular (375 px) e desktop.

| Fluxo §10 | Resultado | Evidência |
|---|---|---|
| 1. Home → busca (bairro Fanny) → listagem → imóvel → WhatsApp | ✅ | `/comprar?bairro=Fanny` → "1 imóvel à venda"; link `wa.me/5541999960040` com "Tenho interesse no imóvel cód. DM006 … + link" |
| 2. Formulário → lead "Novo" no painel | ✅ | contato real de teste do usuário às 14:09 apareceu como "Novo" (feito após a troca da chave) |
| 3. Login | ⚠️ não reexecutado hoje | validado na DM-008 (07/12); hoje o usuário entrou no painel local sem erro |
| 4–6, 8. Criar, publicar, vendido, destaque, excluir | ⚠️ não reexecutado (exige gravar dados; sem alteração de código nessas ações desde a DM-008) | — |
| 7. Vendido nunca visível ao visitante | ✅ no site / ❌ na API (achado 3) | DM015: URL direta 404, fora do sitemap e de `/comprar`; legível pela API pública |
| Painel celular (início, contatos, editor) | ✅ | largura 375 px em todas (correção `5971613`) |
| Páginas públicas a 375 px (home, comprar, contato, anuncie, sobre, imóvel) | ✅ | `scrollWidth = 375` em todas |
| 404 | ✅ | `/nao-existe` → 404 com `noindex` |

### 4. Frontend
- ✅ Todas as imagens com `alt` (9 páginas públicas, 0 sem `alt`); 1 `h1` por página; `meta description` em todas.
- ✅ Lighthouse acessibilidade 100 e boas práticas 100 (home e imóvel).
- ✅ Console sem erros de aplicação (só os 404 provocados pelo teste).
- ✅ CLS 0.
- ✅ XSS refletido: `?bairro=<script>…` não volta ao HTML.
- ⚠️ Desempenho celular da home 84 (achado 6).
- ⚠️ `h1` da home sem espaço (achado 10); home sem canonical (achado 11).
- ⚠️ SEO 66–69: só `is-crawlable` (o `noindex` é proposital até o lançamento).

### 5. Backend
- ✅ Validação no servidor nos 3 formulários (nome, e-mail, telefone, consentimento); mensagem limitada a 2.000.
- ✅ Contato gravado primeiro; falha do aviso não derruba o formulário nem duplica (DM-002).
- ✅ `novoRascunho` repete com outro código se der colisão (achado 12 de 07/12 resolvido).
- ✅ Publicar exige título, bairro e foto, no editor e no card.
- ✅ Banco com `check` em status, finalidade, números ≥ 0 e origem do lead.
- ⚠️ Sem limite de envios (achado 1) e sem limite de tamanho nos campos curtos (achado 2).
- ⚠️ Ordem banco ↔ Storage na exclusão e erros ignorados (achado 7).

### 6. DevOps
- ✅ Home com fotos do Supabase; `/painel` → 307 para `/painel/entrar`.
- ✅ Cabeçalhos: CSP ativa, HSTS (1 ano, preload), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, sem `X-Powered-By`.
- ✅ `robots.txt` bloqueia tudo (versão de apresentação); `sitemap.xml` com 20 URLs, só publicados.
- ✅ CI em todo push; funções agendadas `manter-ativo` (diária) e `limpar-contatos` (semanal) ativas.
- ✅ Chave secreta do Supabase trocada hoje (DM-004) e conferida no ar.
- ✅ Keystatic desligado em produção (404).
- ⚠️ Repositório público (achado 4).
- ⚠️ Backup de 07/12 e sem monitoramento (achado 12).
- ⚠️ Domínio próprio pendente (DM-012).

### 7. Cibersegurança

| Item | Status | Evidência |
|---|---|---|
| S1 Nenhum segredo no git | ✅ | `git ls-files` só tem `.env.example`; nenhum valor `sb_secret_…` no histórico |
| S2 Chave secreta só no servidor | ✅ | `src/lib/supabase/admin.ts` (`server-only`); valor da chave ausente de `.next/static` (o único `sb_secret_` é o teste de prefixo do supabase-js) |
| S3 Actions do painel com `exigirUsuario()`; `/painel/*` protegido | ✅ | `src/app/painel/acoes.ts` (todas as ações exportadas, exceto `entrar`/`sair`); `src/proxy.ts:31-35`; 307 sem sessão |
| S4 RLS ativo; anônimo não lê rascunhos nem leads | ✅ / ⚠️ | leads → 401 `permission denied`; nenhum rascunho na API; **vendidos legíveis** (achado 3) |
| S5 Cadastro público desligado | ✅ | `disable_signup: true` |
| S6 Validação, tamanho e antispam | ⚠️ | antispam ✅; tamanho só na mensagem (achado 2); sem limite de envios (achado 1) |
| S7 Cabeçalhos e CSP | ✅ | `curl -I` (acima); CSP inclui o GA4 (`www.google.com`) |
| S8 Painel `noindex` e no robots | ✅ | layout do painel com `robots: noindex`; `robots.txt` bloqueia tudo |
| S9 Upload só imagem, 10 MB | ✅ | bucket com `file_size_limit` e `allowed_mime_types` (`0001_inicial.sql:127-132`) |
| S10 Chave rotacionada | ✅ | DM-004 feita hoje; formulário no ar gravou com a chave nova |
| P1 Qualquer autenticado tem acesso total | ✅ mitigado | signup desligado; papel por usuário em aberto (achado 9) |
| P2 Chave colada em chat | ✅ | rotacionada (S10) |
| P3 Formulários sem limite de taxa | ❌ | achado 1 |
| P4 CSP | ✅ | ativa em produção |
| P5 Login sem limite próprio | ⚠️ | achado 5 |
| Open redirect no `volta` | ✅ | servidor só aceita destino que começa com `/painel` (`acoes.ts:38`); `//evil.example` vira `/painel` |
| XSS com texto do banco | ✅ | só 2 `dangerouslySetInnerHTML`, ambos JSON-LD com `serializarJsonLd` (escapa `<`); e-mail com `escapar()` |
| Actions do painel sem sessão | ✅ | `exigirUsuario()` redireciona antes de qualquer consulta; RLS como segunda barreira |
| CSRF nas actions | ✅ | proteção de origem padrão das server actions do Next |
| Repositório público | ⚠️ | achado 4 |

## Próximas histórias sugeridas

| ID sugerido | Título | Prioridade |
|---|---|---|
| DM-014 | Limite de envios nos formulários + tamanho máximo dos campos (achados 1 e 2) | **Alta**: antes de ligar o aviso pelo Gmail |
| DM-015 | RLS: API pública só com imóveis publicados (achado 3) | Média |
| DM-016 | Segurança das contas: repositório privado, MFA no painel, senha forte (achados 4 e 5) | Média (repositório e MFA são configuração, sem código) |
| DM-017 | Robustez do painel: ordem banco/Storage na exclusão, erros visíveis, imagens só do projeto (achados 7 e 8) | Baixa |
| DM-018 | Acabamento: `h1` da home, canonical, TODOs, `npm audit`, desempenho da home no celular (achados 6, 10, 11, 13, 14) | Baixa (junto do pente fino de layout) |
| DM-003 | Revisão jurídica de termos e privacidade | Alta para o lançamento (decisão da cliente) |
| — | Antes da apresentação: `npm run backup` | Imediato, manual |
