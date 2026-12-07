# DM-006 — Verificação automática (CI) a cada envio para o GitHub

Status: **Done** · publicado em produção em 2026-12-07 (CI ✅ na deborah-moreira, commit 86f4141) · Branch: `feature/dm-006-ci` · Origem: validação de 2026-12-07 (achado #7)

---

## New

### Descrição
Lint, checagem de tipos e build só rodam na máquina de quem desenvolve (`npm run check`). Se alguém
esquecer de rodar, o erro só aparece no build do Netlify, depois que o código já foi para a branch
de produção.

### Persona
Desenvolvedor (e, indiretamente, a consultora, que não fica com o site quebrado).

### Contexto
O repositório `Gabronx/DM-IMOVEIS` é público: GitHub Actions é gratuito e sem limite de minutos.
Simulado em 2026-12-07: um checkout limpo, **sem nenhuma variável de ambiente**, passa em
`npm ci` + `npm run check` em ~1 min (sem Supabase o build usa `src/data/imoveis.json`).

---

## Explorer (PM)

### História
Como **desenvolvedor**, quero que o GitHub rode lint, tipos e build em todo envio, para saber se
uma branch está boa **antes** de juntá-la à `deborah-moreira`, que publica o site.

### Fluxo principal
1. O desenvolvedor envia (push) uma branch para o GitHub.
2. O GitHub Actions instala as dependências e roda lint, tipos e build, em passos separados.
3. O resultado (✅ ou ❌) aparece no commit, na aba Actions e na PR.
4. Só com ✅ a branch é juntada à `deborah-moreira` (regra do step Deploy da esteira).

### Fluxos alternativos / exceções
- A. Erro de lint, tipo ou build: o CI fica ❌ e mostra em qual passo e qual linha falhou.
- B. Dois envios seguidos na mesma branch: o CI anterior é cancelado e só o mais recente roda.
- C. Rodar de novo sem novo commit: botão "Run workflow" na aba Actions.

### Dependências
- Arquivos: `.github/workflows/ci.yml` (novo), `.claude/commands/downstream-deploy.md`,
  `docs/WORKFLOW.md`, `docs/ARQUITETURA.md`, `README.md` (selo do CI)
- Segredos: **nenhum** (o CI não acessa o Supabase)
- Conteúdo da cliente: nenhum

### Critérios de aceite funcionais
- [x] CA1 — Todo push, em qualquer branch, dispara o CI (passos 1–2)
- [x] CA2 — O CI roda lint, tipos e build em passos separados, com Node 22 (o mesmo do Netlify) (passo 2)
- [x] CA3 — O CI fica ✅ quando o código está bom (passo 3)
- [x] CA4 — O CI fica ❌ e aponta o passo quando há um erro (alt. A)
- [x] CA5 — O CI não usa nenhum segredo e só tem permissão de leitura no repositório
- [x] CA6 — A esteira só permite o merge na `deborah-moreira` com CI ✅ (passo 4)
- [x] CA7 — Envio novo na mesma branch cancela o CI anterior (alt. B)

---

## QA Explorer

```gherkin
Funcionalidade: CI no GitHub Actions

  # CA1, CA2, CA3
  Cenário: Branch com código bom
    Dado uma branch sem erros
    Quando eu envio a branch para o GitHub
    Então o workflow "CI" roda os passos de lint, tipos e build com Node 22
    E o resultado é sucesso

  # CA4
  Cenário: Branch com erro de tipo
    Dado uma branch com um erro de TypeScript
    Quando eu envio a branch para o GitHub
    Então o resultado é falha
    E o passo que falhou é o de tipos

  # CA5
  Cenário: Sem segredos
    Quando eu leio o arquivo do workflow
    Então ele não referencia nenhum secret
    E a permissão é só "contents: read"

  # CA6
  Cenário: Deploy só com CI verde
    Dado que o CI da branch falhou
    Quando sigo o step Deploy da esteira
    Então o merge na deborah-moreira não é feito

  # CA7
  Cenário: Envios seguidos
    Dado que o CI de um commit está rodando
    Quando envio outro commit na mesma branch
    Então o CI anterior é cancelado
```

| Critério | Cenários |
|---|---|
| CA1, CA2, CA3 | Branch com código bom |
| CA4 | Branch com erro de tipo |
| CA5 | Sem segredos |
| CA6 | Deploy só com CI verde |
| CA7 | Envios seguidos |

---

## Tech Explorer

- `.github/workflows/ci.yml`:
  - gatilhos: `push` em qualquer branch e `workflow_dispatch` (rodar à mão);
  - `concurrency` por branch com `cancel-in-progress`;
  - `permissions: contents: read`;
  - `ubuntu-latest`, Node 22 (`actions/setup-node@v7` com cache do npm; ações em versões que rodam em Node 24), `npm ci`, cache de
    `.next/cache` para acelerar o build;
  - passos separados: `npm run lint`, `npm run typecheck`, `npm run build`; `timeout-minutes: 15`.
- Por que não rodar com as chaves do Supabase: o objetivo é pegar erro de código. Sem as chaves o
  build usa os dados locais e não precisa de segredo nenhum no GitHub (repositório público).
- `downstream-deploy.md` e `WORKFLOW.md`: pré-condição "CI ✅ no último commit da branch".
- Limite: o Netlify continua publicando todo push na `deborah-moreira`, mesmo com CI ❌. A
  proteção é o processo (só juntar com CI ✅). Bloquear de verdade exigiria PR obrigatória com
  regra de branch no GitHub; fica como opção.

### Riscos
- Build no CI usa dados locais, não o Supabase: um erro que só acontece com dados reais não é pego
  aqui (continua sendo pego no build do Netlify e no QA).

---

## Ready

| Passo do fluxo | Critério | Cenário Gherkin | Arquivo/ação/tela |
|---|---|---|---|
| 1. Push | CA1 | Branch com código bom | `ci.yml` (`on: push`) |
| 2. Lint, tipos, build | CA2, CA5 | Código bom; Sem segredos | `ci.yml` (jobs/steps, permissions) |
| 3. Resultado visível | CA3, CA4 | Código bom; Erro de tipo | GitHub → Actions / commit |
| 4. Merge só com ✅ | CA6 | Deploy só com CI verde | `downstream-deploy.md`, `WORKFLOW.md` |
| Alt. A erro | CA4 | Erro de tipo | `ci.yml` |
| Alt. B envios seguidos | CA7 | Envios seguidos | `ci.yml` (`concurrency`) |
| Alt. C rodar à mão | CA1 | — (verificado na aba Actions) | `ci.yml` (`workflow_dispatch`) |

- [x] Nenhuma célula vazia
- [x] Sem dependência de conteúdo da cliente
- [x] Pronta para desenvolvimento

---

## Code Review

- Novo: `.github/workflows/ci.yml`. Alterados: `.claude/commands/downstream-deploy.md` (pré-condição
  CI ✅), `docs/WORKFLOW.md`, `docs/ARQUITETURA.md` (stack e gates), `README.md` (selo do CI).
- Ajuste feito no QA: o GitHub avisou que `checkout@v4`, `setup-node@v4` e `cache@v4` usam Node 20
  (descontinuado). Atualizadas para `checkout@v7`, `setup-node@v7` e `cache@v6`, que usam Node 24
  (conferido no `action.yml` de cada uma).
- Segurança: nenhum `secrets.` no workflow; `permissions: contents: read`; gatilho só `push` e
  `workflow_dispatch` (sem `pull_request_target`).
- Simulação local antes do primeiro envio: checkout limpo, sem `.env.local`, `npm ci` +
  `npm run check` passam em ~1 min.

## QA — 2026-12-07 (GitHub Actions real)

Evidências em `docs/stories/DM-006/evidencias/manual/`.

| Cenário | Resultado | Evidência |
|---|---|---|
| Branch com código bom | ✅ run 47844978161: lint, tipos e build ✅ em 47 s | `01-ci-verde.txt` |
| Branch com erro de tipo (branch descartável `test/dm-006-ci-falha`) | ✅ run 47845044777: falha no passo **Tipos**, build pulado; o GitHub aponta `src/lib/teste-ci.ts:2 — Type 'string' is not assignable to type 'number'` | `02-ci-vermelho-e-cancelado.txt` |
| Envios seguidos na mesma branch | ✅ run 47845036168 (envio 1) **cancelado** em 3 s pelo envio 2 | `02-ci-vermelho-e-cancelado.txt` |
| Sem segredos, só leitura | ✅ leitura do `ci.yml` | `.github/workflows/ci.yml` |
| Deploy só com CI verde | ✅ pré-condição no step Deploy e no WORKFLOW | `downstream-deploy.md`, `WORKFLOW.md` |
| Ações em Node 24 | ✅ run 47845308413: tudo ✅ em 33 s (com cache), **nenhum aviso** do GitHub | `03-ci-verde-node24.txt` |

A branch de teste foi apagada do GitHub depois do teste.

