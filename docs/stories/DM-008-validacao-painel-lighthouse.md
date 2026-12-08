# DM-008 — Validação do painel (fluxos 3–8) + Lighthouse

Status: **Done** · Publicado em 2026-12-07/08 (`deborah-moreira`, commits `b78c928` e `983a94e`) · Branch:
`feature/dm-008-validacao-painel-lighthouse` e `fix/dm-008-painel-acoes` · Origem: validação de 2026-12-07 (achado 11)

---

## New

### Descrição
A validação de 2026-12-07 não rodou o Lighthouse e não percorreu logada os fluxos 3–8 de
`ARQUITETURA.md §10`. Boa parte do painel foi testada na DM-007, mas faltava fechar os fluxos e
medir desempenho, acessibilidade, boas práticas e SEO.

### Persona
Visitante (site rápido e acessível), consultora (painel confiável), dono do site (Google).

---

## Explorer (PM)

### Fluxo principal
1. Lighthouse (celular e computador) em home, comprar, imóvel, contato, sobre, anuncie e login.
2. Fluxos 3–8 de `ARQUITETURA.md §10`.
3. O que falhar vira correção nesta história.

### Critérios de aceite funcionais
- [x] CA1 — Lighthouse executado e registrado; desempenho ≥ 85 e acessibilidade e boas práticas ≥ 95 em todas
- [x] CA2 — SEO: nenhuma falha além do `noindex` proposital antes do lançamento
- [x] CA3 — Fluxo 3: login errado mostra mensagem; login certo abre o painel
- [x] CA4 — Fluxos 4–6: publicar, vendido/voltar ao site e destaque refletem no site (no ar, com imóvel de teste)
- [x] CA8 — Ação do card nunca é ignorada em silêncio ("Salvando…" até terminar)
- [x] CA5 — Fluxo 7: rascunho não aparece em listas, sitemap, API pública nem na URL direta (404)
- [x] CA6 — Fluxo 8: excluir imóvel remove as fotos do Storage (DM-007)
- [x] CA7 — Endereço de imóvel inexistente responde 404; endereço antigo redireciona (308)

---

## Achados e correções

1. **Imóvel inexistente dava 500 no Netlify.** `/imovel/<qualquer coisa>` que não existe (vendido,
   excluído, rascunho, link errado) mostrava a tela de erro do Next com status 500. O `notFound()`
   roda dentro do `<Suspense>`, depois que a resposta começou (streaming); localmente vira 200 com
   `noindex`, e no Netlify vira 500. Pior para o visitante e para o Google.
   **Correção:** `export const ensureStatic = "navigation"` na página do imóvel. A página inteira é
   estática (dados por `use cache`), e para um endereço fora do build o Next espera a página ficar
   pronta antes de responder, então o 404 sai de verdade. O build aceitou sem mudar mais nada.
2. **Link antigo de imóvel dava 500 no Netlify** (mesma causa, com `permanentRedirect`): quando o
   título muda, o endereço muda. Com a correção, responde 308 para o endereço atual.
3. **Clique ignorado no card do painel (achado no teste no ar).** Cada ação do card leva 2–4 s
   (várias idas ao Supabase). Nesse tempo os botões só ficavam meio apagados e o clique seguinte era
   ignorado sem aviso: "Voltar ao site" parecia funcionar e o imóvel continuava vendido.
   **Correção:** o card troca os botões por "Salvando…" (visível mesmo sem o mouse em cima) até
   terminar; `exigirUsuario()` com `cache()` do React confere o login uma vez por pedido.
4. **Contraste:** "Tenho interesse" (dourado `#8b6b2e` sobre o cinza do bloco, 4,37:1) passa para
   `text-gold-deep` (6,8:1). O outro aviso (telefone do cabeçalho sobre a foto do banner) é falso
   positivo: o Lighthouse compara com a cor de fundo da página e não enxerga a foto.

---

## QA — 2026-12-07

### Lighthouse (site publicado, antes das correções)
Resumo completo em `DM-008/evidencias/lighthouse/01-notas-antes.txt`.

| | Desempenho | Acessibilidade | Boas práticas | SEO |
|---|---|---|---|---|
| Celular (7 páginas) | 87–100 (home e anuncie 87–89, LCP 3,7 s) | 97–100 | 100 | 66–69 (só o `noindex`) |
| Computador (7 páginas) | 99–100 | 97–100 | 100 | 66–69 (só o `noindex`) |

CLS 0 em todas (0,013 no login, computador).

### Fluxos
| Fluxo | Resultado |
|---|---|
| 3 — login errado (no ar, e-mail inventado) | ✅ "E-mail ou senha incorretos." e continua na tela de login |
| 3 — login certo | ✅ feito pelo usuário na DM-007 (build local) |
| 7 — rascunho DM013 | ✅ fora de comprar, alugar, home e sitemap; API pública devolve só os 12 publicados; URL direta: era 500 no ar → 404 com a correção |
| 8 — excluir imóvel | ✅ DM-007: 0 fotos e 0 arquivos no Storage depois de excluir |
| Imóvel inexistente / link antigo (build local) | ✅ 404 com a página "Esta página não foi encontrada" / 308 para o endereço atual |
| Imóvel real depois da correção | ✅ 200; navegação vinda de /comprar, galeria e formulário funcionam |
| 4 — publicar (no ar, feito pelo usuário) | ✅ imóvel criado depois do deploy apareceu em /comprar e no sitemap; página nova respondeu 200 (endereço fora do build) |
| 5 — vendido (no ar) | ✅ sumiu de /comprar e da home; link direto 404 |
| 5 — voltar ao site, 1ª rodada | ❌ cliques durante o salvamento ignorados; banco seguiu "vendido" (`atualizado_em` sem nova gravação) → corrigido (achado 3) |
| 5 — vendido e voltar ao site, depois da correção (no ar, usuário) | ✅ "Salvando…" aparece, avisos certos embaixo, as duas gravações conferidas no banco |
| 6 — destaque (no ar, usuário) | ✅ "Destacar" com ordem 3; apareceu na 3ª posição dos destaques da home |
| 8 — excluir no ar (DM014, 5 fotos) | ✅ 0 fotos no banco, 0 arquivos no Storage, nenhum órfão no bucket |
