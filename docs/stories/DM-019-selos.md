# DM-019 — Selos do imóvel: Estuda permuta, Reservado e Exclusivo

Status: **In Progress** · Branch: `feature/DM-019-selos` · Origem: pedido do usuário, com 3 imagens de exemplo (2026-12-09)

---

## Decisões
| Selo | Lugar na foto do card | Cor | Como ligar no painel |
|---|---|---|---|
| Estuda permuta | embaixo, à direita | `#B5965A` (era `#C2B293`, apagado sobre fotos claras) | botão "Selo Estuda permuta" (já existia) |
| Reservado | em cima, à direita | dourado do site (`gold`) | situação "Reservado" (já existia) |
| Exclusivo | faixa inteira no pé da foto | preto | botão "Selo Exclusivo" (**novo**) |

- Os selos podem aparecer juntos: com a faixa "Exclusivo", o "Estuda permuta" sobe para não ficar por cima dela.
- Em card estreito com "Reservado", um tipo longo ("Casa em condomínio") é cortado com reticências em vez de ser coberto.
- A página do imóvel usa as mesmas cores.

## Critérios de aceite
- [x] CA1 — Posições e cores iguais aos exemplos, no computador e no celular
- [x] CA2 — Os três selos juntos não se sobrepõem
- [x] CA3 — Migração `0005_exclusivo.sql` aplicada no Supabase **antes do deploy** (sem a coluna, o site fica sem imóveis)
- [x] CA4 — "Exclusivo" ligado pelo painel aparece no site (conferido pelo usuário no iPhone)
