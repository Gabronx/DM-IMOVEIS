# Esteira de desenvolvimento — DM Consultoria Patrimonial

Esteira adaptada do workflow do projeto Ordin. Cada step tem um comando em `.claude/commands/`
(no Claude Code, digite `/` + nome do comando e descreva a tarefa depois dele).

Projeto de um desenvolvedor só: os "papéis" são lentes de revisão que o Claude assume, não pessoas
diferentes. A diretiva técnica é `docs/ARQUITETURA.md`.

## Visão geral

```
UPSTREAM (definir)                                   DOWNSTREAM (entregar)
New → Explorer → QA Explorer → Tech Explorer → Ready → To Do → In Progress → Code Review → QA → Deploy
```

| Step | Comando | Papel | Saída |
|---|---|---|---|
| New | `/upstream-new` | qualquer um | história no template mínimo |
| Explorer | `/upstream-explorer` | PM | história completa + critérios de aceite |
| QA Explorer | `/upstream-qa-explorer` | QA | cenários Gherkin (contrato de aceite) |
| Tech Explorer | `/upstream-tech-explorer` | Frontend + Backend | solução técnica (arquivos, actions, SQL) |
| Ready | `/upstream-ready` | time | checklist + tabela de rastreabilidade |
| To Do | `/downstream-todo` | dev | branch criada, história lida |
| In Progress | `/downstream-in-progress` | dev | código + `npm run check` verde + PR |
| Code Review | `/downstream-code-review` | revisor | PR revisada (inclui `/code-review`) |
| QA | `/downstream-qa` | QA | cenários executados + evidências |
| Deploy | `/downstream-deploy` | DevOps | merge na branch de produção + checagem no ar |

Papéis avulsos (para perguntas fora de uma história): `/pm`, `/qa`, `/frontend`, `/backend`,
`/devops`, `/security`.

Auditoria completa do site, passando por todos os papéis: `/validar-site`.

## Histórias

- ID: `DM-001`, `DM-002`, … (sequencial).
- Arquivo da história: `docs/stories/DM-XXX-titulo-curto.md` (os steps do upstream vão sendo
  acrescentados no mesmo arquivo).
- Evidências de teste: `docs/stories/DM-XXX/evidencias/e2e/` e `.../manual/`. Entram no mesmo PR.

## Branches

- Produção: `deborah-moreira` (Netlify publica cada push). `main` é o modelo para clonar.
- Trabalho novo parte de `deborah-moreira`: `feature/dm-XXX-…`, `fix/dm-XXX-…`, `docs/…`.
- PR sempre contra `deborah-moreira`. Merge só com `npm run check` verde, **CI verde no GitHub** e QA aprovado.
- CI: `.github/workflows/ci.yml` roda lint, tipos e build em todo push, em qualquer branch
  (GitHub → Actions). Não usa segredos. O Netlify não espera o CI: a regra acima é o que protege a
  produção.

## Regra de ouro (herdada do Ordin, achado ORD-194)

Todo passo do Fluxo principal precisa virar critério de aceite → cenário Gherkin → arquivo/tela/ação.
Comportamento que existe só em prosa some no caminho. O step Ready confere isso numa tabela.
