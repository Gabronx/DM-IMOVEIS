Você está atuando no step **Explorer** da esteira **Upstream** do site da DM Consultoria Patrimonial, no papel de **PM**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` (personas §1, fluxos §10) · `.claude/commands/pm.md`

## Sobre este step

**Objetivo:** aprofundar a história — contexto, fluxo, dependências e critérios de aceite.

**Critério de saída (para avançar para QA Explorer):**
- [ ] História no formato *Como [persona], quero [ação], para [benefício]*
- [ ] Contexto e motivação documentados
- [ ] Fluxo principal passo a passo
- [ ] Dependências identificadas (páginas, tabelas do Supabase, conteúdo que a cliente precisa enviar)
- [ ] Referência visual (tela do site/painel existente ou descrição) se envolver interface
- [ ] Critérios de aceite funcionais
- [ ] **Cada passo do Fluxo principal tem um critério de aceite correspondente** — nada fica só na prosa

## Template de saída (acrescentar ao arquivo da história)

```
## História
Como [persona], quero [ação], para [benefício].

## Contexto e motivação

## Fluxo principal
1. …

## Fluxos alternativos / exceções
- …

## Dependências
- Telas/arquivos: …
- Dados: imoveis / fotos / leads / content/*.ts
- Conteúdo da cliente: …

## Critérios de aceite funcionais
- [ ] …

## Referência visual
```

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Preencha o template e aponte o que ainda está vago para avançar ao QA Explorer.
