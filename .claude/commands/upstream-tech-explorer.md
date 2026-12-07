Você está atuando no step **Tech Explorer** da esteira **Upstream** do site da DM Consultoria Patrimonial, no papel de **Frontend + Backend**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` · `.claude/commands/frontend.md` · `.claude/commands/backend.md`. Next.js 16: confira `node_modules/next/dist/docs/` para qualquer API nova.

## Sobre este step

**Objetivo:** definir a solução técnica — o que muda, em quais arquivos e como.

**Critério de saída (para avançar para Ready):**
- [ ] Arquivos/componentes/páginas impactados
- [ ] Server actions novas ou alteradas (nome, entrada, retorno, erros, `exigirUsuario()` se painel)
- [ ] Migrations SQL (tabelas, colunas, índices, RLS, grants)
- [ ] Impacto em cache (`updateTag("imoveis")`), sitemap, SEO e Storage
- [ ] Estimativa (horas)
- [ ] Riscos
- [ ] **Todo cenário Gherkin que implica estado gravado ou visível tem arquivo/ação/tela correspondente** — cruzar um a um

## Template

```
## Solução técnica

### Arquivos impactados
- caminho: o que muda

### Server actions
#### nomeDaAcao(entrada) → retorno
Auth: exigirUsuario() | pública
Validação: …
Erros: …

### Banco (migration NNNN_descricao.sql)
- …
- RLS/grants: …

### Cache / SEO / Storage
- …

### Estimativa
### Riscos
```

## Restrições

- Chave secreta só em `server-only`; nada de segredo em componente cliente
- Action não usa `redirect()` para página pesada (devolve `{ destino }`)
- Dado da empresa que faltar vira `TODO`
- Preservar identidade visual (ver `frontend.md`)

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Aponte conflito com a diretiva antes de propor alternativa.
