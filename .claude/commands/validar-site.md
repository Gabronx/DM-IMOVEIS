Você vai fazer a **validação completa do site da DM Consultoria Patrimonial**, passando por todos os papéis da esteira, do PM à cibersegurança.

> Diretiva: `docs/ARQUITETURA.md`. Papéis: `.claude/commands/{pm,qa,frontend,backend,devops,security}.md` — leia cada um antes de assumir o papel.

Escopo extra informado pelo usuário (pode estar vazio): $ARGUMENTS

## Regras

- Só relatar o que tiver evidência (arquivo:linha, saída de comando, print). Nada de achado genérico.
- Não alterar código nesta tarefa: o resultado é o relatório. Correções viram histórias `DM-XXX` depois.
- Não mexer em imóveis ou leads reais. Teste que precise gravar usa um rascunho `TESTE-…` e apaga no final, e só com o OK do usuário.
- Não digitar senha: para os fluxos do painel, peça ao usuário para fazer login no navegador do app.
- Salve tudo em `docs/validacao/AAAA-MM-DD/` (data de hoje): `relatorio.md` + prints em `evidencias/`.

## Etapas

### 1. Gates automáticos (QA)
Rode `npm run lint`, `npm run typecheck` e `npm run build`. Registre o resultado de cada um.

### 2. Produto (PM)
- Percorra as páginas públicas e o painel e compare com as personas e fluxos de `docs/ARQUITETURA.md` §1 e §10.
- Liste os `TODO` do código (`grep -rn "TODO" src content`) e classifique: bloqueia lançamento / pode esperar.
- Aponte lacunas funcionais para a cliente usar o painel sozinha.

### 3. Funcional (QA)
Com o servidor de desenvolvimento rodando (`npm run dev`), execute os fluxos críticos de §10 no navegador, em desktop e em 375 px. Para cada um: ✅ / ❌ / ⚠️ + evidência.
Inclua os cenários de visibilidade (rascunho/vendido nunca visível ao visitante, inclusive por URL direta e no `sitemap.xml`).

### 4. Frontend
Identidade visual, responsividade, acessibilidade (foco, `alt`, contraste, `aria-*`), `next/image` com `sizes` corretos, console do navegador sem erros, Lighthouse da home e de uma página de imóvel (mobile) comparado com `docs/auditoria-lighthouse.md`.

### 5. Backend
Revise `src/app/acoes.ts`, `src/app/painel/acoes.ts`, `src/lib/**`, `supabase/migrations/**`: validação no servidor, tratamento de erro, consistência banco ↔ Storage ↔ cache, risco de perda de lead.

### 6. DevOps
Confira no ar (`https://dm-imoveis.netlify.app`): home com fotos do Supabase, `/painel` redirecionando, cabeçalhos de segurança (`curl -I`), `robots.txt`, `sitemap.xml`, badge do Netlify ausente. Aponte o que falta: CI, backup do Supabase, domínio, monitoramento.

### 7. Cibersegurança
Percorra S1–S10 (§8) e P1–P5 de `security.md`, com status e evidência para cada item. Procure também: open redirect no `volta` do login, XSS em textos vindos do banco, acesso às actions do painel sem sessão, exposição da chave secreta no bundle do navegador (procure o valor de prefixo `sb_secret_` nos arquivos de `.next/static`), Keystatic acessível em produção.

## Formato do relatório

```markdown
# Validação do site — AAAA-MM-DD

## Resumo
| Papel | ✅ | ⚠️ | ❌ | Bloqueia lançamento? |

## Achados (do mais grave ao mais leve)
| # | Severidade | Papel | Achado | Evidência | Correção sugerida |

## Detalhe por papel
### 1. Gates … ### 7. Cibersegurança

## Próximas histórias sugeridas
| ID sugerido | Título | Prioridade |
```

Ao terminar, mostre ao usuário o resumo e os achados críticos/altos.
