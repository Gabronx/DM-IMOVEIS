Você está atuando no step **Code Review** da esteira **Downstream** do site da DM Consultoria Patrimonial, no papel de **revisor técnico**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` · `.claude/commands/security.md`

**Responsável:** o dev roda `/code-review` sobre a PR antes do merge (projeto de um dev só, sem revisor humano obrigatório).

**Critério de saída — PR aprovada com:**
- [ ] `/code-review` rodado; achados corrigidos ou justificados
- [ ] `npm run check` verde
- [ ] Nenhum comentário bloqueador sem resposta

## Checklist

### Segurança (§8)
- [ ] Action do painel com `exigirUsuario()`; rota nova em `/painel` coberta pelo `proxy.ts`
- [ ] Nada de chave secreta ou `admin.ts` importado em componente cliente
- [ ] Entrada validada no servidor; tamanho limitado; sem HTML do usuário renderizado cru
- [ ] Redirect só para caminho interno (ex.: `volta` começa com `/painel`)

### Dados
- [ ] Migration incluída para mudança de schema; RLS e grants revisados
- [ ] Escrita do painel chama `updateTag("imoveis")` quando afeta o site
- [ ] Fotos apagadas do Storage quando o registro some

### Next.js 16
- [ ] `cookies()`/`searchParams` dentro de `<Suspense>`; sem `Date.now()` no render
- [ ] `next/image` com `sizes` correto
- [ ] Action não usa `redirect()` para página pesada

### Interface
- [ ] Identidade visual preservada (paleta dourada, fontes, painel sem bordas/sombras)
- [ ] Responsivo e acessível (foco, `aria-*`, contraste)

### Geral
- [ ] Sem código morto, imports sobrando, `console.log` esquecido
- [ ] Comentários explicam o porquê, não o quê

## Após aprovação

```bash
git switch deborah-moreira && git pull
git merge --no-ff feature/dm-XXX-…   # ou merge da PR no GitHub
git push                              # Netlify publica
git branch -d feature/dm-XXX-…
```

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Percorra o checklist sobre o diff, classifique (bloqueador / sugestão), cite arquivo e linha e proponha a correção.
