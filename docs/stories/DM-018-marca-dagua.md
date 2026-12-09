# DM-018 — Marca d'água nas fotos dos imóveis

Status: **In Progress** · Branch: `feature/DM-018-marca-dagua` · Origem: pedido do usuário (2026-12-09)

---

## New

### Descrição
Toda foto de imóvel deve ter a mesma marca d'água, no centro, moderna e sutil, aplicada sozinha e sem pesar no site.
Marca escolhida pela DM: **BRANCO3** (símbolo + "Deborah Moreira").

---

## Explorer (PM)

### Decisões
- A marca entra **no envio pelo painel**, no mesmo passo que reduz a foto. O visitante recebe uma imagem comum.
- Branca e translúcida, com sombra suave para aparecer em parede clara. No centro, para não ser cortada nos cards.
- Se a marca não carregar, a foto **não é enviada** e aparece na lista de falhas.
- O Supabase guarda só a versão com marca (plano free: 1 GB). As originais ficam com a consultora.

### Critérios de aceite
- [x] CA1 — Foto nova sai com a BRANCO3 centralizada, em fotos horizontais, verticais e panorâmicas
- [x] CA2 — Visível em fundo claro e escuro
- [x] CA3 — Sem a marca, a foto não é enviada
- [x] CA4 — O painel avisa para enviar as fotos sem marca
- [ ] CA5 — Envio real pelo painel, com login, no computador e no iPhone
- [ ] CA6 — Fotos atuais (DM001–DM012) padronizadas: depende das originais sem marca

### Tech
- `src/lib/painel/foto.ts` (`prepararFoto`) e `public/img/marca-dagua.png` (transparência e sombra já no arquivo).

---

## QA
Função testada no Chrome com 6 imagens (3 fotos horizontais, 1 vertical, parede branca, panorâmica escura): 0,2 a 1,2 s por foto.
Arquivo da marca ausente: as 6 foram bloqueadas.
