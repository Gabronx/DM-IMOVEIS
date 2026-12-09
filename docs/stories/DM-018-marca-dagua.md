# DM-018 — Marca d'água e fotos do iPhone (HEIC e ProRAW)

Status: **In Progress** · Branch: `feature/DM-018-marca-dagua` · Origem: pedido do usuário (2026-12-09)

---

## New

### Descrição
Toda foto de imóvel deve ter a mesma marca d'água, no centro, moderna e sutil, aplicada sozinha e sem pesar no site.
Marca escolhida pela DM: **BRANCO3** (símbolo + "Deborah Moreira").

A consultora fotografa com iPhone: HEIC e Apple ProRAW (.dng) também precisam ser aceitos e reduzidos.

---

## Explorer (PM)

### Decisões
- A marca entra **no envio pelo painel**, no mesmo passo que reduz a foto. O visitante recebe uma imagem comum.
- Branca e translúcida, com sombra suave para aparecer em parede clara. No centro, para não ser cortada nos cards.
- Se a marca não carregar, a foto **não é enviada** e aparece na lista de falhas.
- O Supabase guarda só a versão com marca (plano free: 1 GB). As originais ficam com a consultora.
- **HEIC:** o Safari abre sozinho; nos outros navegadores entra o conversor `heic-to`, baixado só na primeira foto HEIC.
- **ProRAW:** usa a versão pronta em JPEG que vem dentro do DNG; os dados crus (25 a 75 MB) nunca são enviados.
  Sem versão pronta de pelo menos 1600 px, a foto é recusada com a explicação.
- No iPhone/iPad o seletor continua só com `image/*`, para o sistema entregar a foto pronta.

### Critérios de aceite
- [x] CA1 — Foto nova sai com a BRANCO3 centralizada, em fotos horizontais, verticais e panorâmicas
- [x] CA2 — Visível em fundo claro e escuro
- [x] CA3 — Sem a marca, a foto não é enviada
- [x] CA4 — O painel avisa para enviar as fotos sem marca
- [ ] CA5 — Envio real pelo painel, com login, no computador e no iPhone, com HEIC e ProRAW **de verdade**
- [ ] CA6 — Fotos atuais (DM001–DM012) padronizadas: depende das originais sem marca
- [x] CA7 — HEIC de 12 e 48 MP aceito no Chrome, com cor e orientação certas
- [x] CA8 — DNG com a estrutura do ProRAW aceito, com orientação certa
- [x] CA9 — Arquivo recusado aparece na lista com o motivo (antes, HEIC sem tipo era ignorado em silêncio)

### Tech
- `src/lib/painel/foto.ts` (`prepararFoto`) e `public/img/marca-dagua.png` (transparência e sombra já no arquivo).
- `src/lib/painel/formatosApple.ts`: HEIC, cor Display P3 e leitura do DNG.
- CSP: `worker-src 'self' blob:` (o conversor roda em um worker).

---

## QA
Função testada no Chrome com 6 imagens (3 fotos horizontais, 1 vertical, parede branca, panorâmica escura): 0,2 a 1,2 s por foto.
Arquivo da marca ausente: as 6 foram bloqueadas.

Formatos da Apple, no build de produção (CSP ativa), com arquivos gerados para o teste (não saíram de um iPhone):

| Arquivo | Antes | Depois | Tempo |
|---|---|---|---|
| HEIC 12 MP | 7,1 MB | 384 KB | 3 s |
| HEIC 48 MP | 28,5 MB | 355 KB | 11 s |
| DNG (estrutura ProRAW) | 42,6 MB | 387 KB | 0,5 s |
