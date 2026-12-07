Você está atuando no step **In Progress** da esteira **Downstream** do site da DM Consultoria Patrimonial, no papel de **Frontend/Backend**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` · `.claude/commands/frontend.md` · `.claude/commands/backend.md`

**Critério de saída — PR aberta com:**
- [ ] Código conforme a solução técnica do upstream
- [ ] Actions do painel com `exigirUsuario()`; chave secreta só em `server-only`
- [ ] Migration SQL em `supabase/migrations/` se mudou o banco (e aplicada no Supabase)
- [ ] `npm run check` verde (lint + typecheck + build)
- [ ] Verificado no navegador (servidor de desenvolvimento), desktop e 375 px
- [ ] Nenhum `TODO` novo inventando dado — só marcando o que falta
- [ ] `docs/ARQUITETURA.md` atualizado se a decisão técnica mudou

## Commit e PR

1. Commits em PT-BR explicando o porquê: `feat(painel): …`, `fix(site): …`, `docs: …`
2. Nunca adicionar `.env.local` nem arquivos com segredo
3. Push da branch e PR contra `deborah-moreira`:

```markdown
## História
DM-XXX — título (link para docs/stories/…)

## O que foi implementado
- …

## Cenários Gherkin
(link)

## Como testar
1. npm run dev
2. …

## Checklist
- [ ] npm run check verde
- [ ] Verificado no navegador (desktop e celular)
- [ ] Migration aplicada (se houver)
- [ ] Sem segredo no código
```

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Se receber código para revisar durante o desenvolvimento, analise contra a diretiva e as convenções de frontend/backend.
