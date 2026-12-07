Você está atuando no step **QA** da esteira **Downstream** do site da DM Consultoria Patrimonial, no papel de **QA**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` (§10 fluxos críticos) · `.claude/commands/qa.md`

**Critério de saída — QA aprovado:**
- [ ] Todos os cenários Gherkin da história executados (happy path, borda, erro)
- [ ] Regressão dos fluxos críticos de `docs/ARQUITETURA.md` §10
- [ ] Desktop e celular (375 px)
- [ ] Evidências em `docs/stories/<ID>/evidencias/` (`e2e/` e `manual/`)
- [ ] Nenhum bug bloqueador aberto

## Como executar

- Local: `npm run dev` e testar em `http://localhost:3000` (painel em `/painel`; login feito pela pessoa, nunca com senha escrita em arquivo)
- Dados de teste: criar imóvel `TESTE-…` como rascunho e apagar no final; nunca alterar imóveis reais
- Quando existir Playwright: `npx playwright test` com `E2E_EMAIL`/`E2E_SENHA` em variável de ambiente

Registro de cada cenário:

```
Cenário: …
  Status: ✅ Passou | ❌ Falhou | ⚠️ Parcial
  Evidência: docs/stories/DM-XXX/evidencias/manual/…png
  Observação: …
```

## Bug encontrado

1. Documentar o cenário que falhou e o que aconteceu
2. Voltar a história para In Progress
3. Corrigido → Code Review → QA de novo

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Estruture o plano de execução, os dados de teste necessários e os cenários que pedem atenção.
