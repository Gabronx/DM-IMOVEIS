# DM-009 — CSP ativa (bloqueando) com relatório de violações

Status: **Done** · Publicado em 2026-12-07 (`deborah-moreira`, commit `efa104e`) · Origem: DM-007

---

## New

### Descrição
A DM-007 publicou a Content-Security-Policy em modo **só-relatório**: o navegador apenas avisa no
console de quem visita, sem bloquear nada. Ninguém vê esse console, então "observar por alguns
dias" não traria informação nenhuma. A proteção só passa a valer quando a CSP bloqueia.

### Persona
Visitante (protegido contra script injetado), dono do site (fica sabendo se algo for bloqueado).

---

## Explorer (PM)

### História
Como **dono do site**, quero que a CSP bloqueie de verdade e que eu fique sabendo de qualquer
bloqueio, para ter a proteção sem correr o risco de algo quebrar sem ninguém perceber.

### Fluxo principal
1. Toda página do build de produção sai com `Content-Security-Policy` (não mais `-Report-Only`).
2. Algo de fora da lista (script, imagem, iframe, conexão) é bloqueado pelo navegador.
3. O navegador envia o relatório para `/api/csp`, que registra uma linha "Violação de CSP" no log
   das funções do Netlify (página, endereço bloqueado, diretiva).

### Fluxos alternativos / exceções
- A. Em desenvolvimento (`npm run dev`) a CSP continua desligada.
- B. Corpo inválido ou enorme em `/api/csp`: responde 204, sem registrar nada além do previsto.
- C. Google Analytics e Meta Pixel (quando os IDs forem configurados): origens oficiais já na lista,
  inclusive Google Signals (`*.g.doubleclick.net`) e `connect.facebook.net` em `connect-src`.

### Critérios de aceite funcionais
- [x] CA1 — Cabeçalho `Content-Security-Policy` com `report-uri /api/csp`; sem `-Report-Only`
- [x] CA2 — Imagem de fora da lista é bloqueada e gera a linha "Violação de CSP" no log
- [x] CA3 — Páginas públicas funcionam sem bloqueio: home, comprar, alugar, sobre, anuncie, termos,
  privacidade, imóvel (galeria e mapa), contato (mapa sob demanda)
- [x] CA4 — Painel logado funciona sem bloqueio: início, "+", envio de fotos, excluir, contatos
- [x] CA5 — `/api/csp` aguenta corpo inválido e grande (204) e não aceita GET (405)

---

## Tech Explorer

- `next.config.ts`: cabeçalho renomeado para `Content-Security-Policy`; `report-uri /api/csp`
  (aceito por Chrome, Firefox e Safari; `report-to` ficaria só no Chrome e exigiria endereço
  absoluto). Acrescentados `https://*.g.doubleclick.net` (img/connect) e
  `https://connect.facebook.net` (connect) para GA4 e Pixel.
- `src/app/api/csp/route.ts` (novo): POST lê até 8 KB, extrai página, endereço bloqueado, diretiva
  e arquivo de origem (200 caracteres cada) e faz `console.warn`. Não grava em banco.

### Riscos
- Uma origem esquecida passa a quebrar a parte do site que depende dela. Mitigação: tudo testado
  no build de produção, e o log mostra imediatamente o que foi bloqueado.
- Ao adicionar algo novo (ex.: vídeo do YouTube: `frame-src https://www.youtube-nocookie.com` e
  `img-src https://i.ytimg.com`), a lista precisa ser atualizada no mesmo deploy.

---

## QA — 2026-12-07 (build de produção local, porta 3001)

| Cenário | Resultado |
|---|---|
| Cabeçalho `Content-Security-Policy` com `report-uri`, sem `-Report-Only` | ✅ |
| Imagem de `example.com` injetada | ✅ bloqueada; log: `Violação de CSP: {"pagina":"http://localhost:3001/","bloqueado":"https://example.com/teste-csp-ativa.png","diretiva":"img-src"}` |
| Home, comprar, alugar, sobre, anuncie, termos, privacidade | ✅ sem bloqueio |
| Imóvel: galeria abre e navega, mapa do Google carrega, nenhuma imagem quebrada | ✅ |
| Contato: "Ver no mapa" carrega o mapa | ✅ |
| Painel: "+", envio de 2 fotos (compressão + upload ao Storage), excluir, contatos | ✅ sem bloqueio; rascunho de teste apagado (0 fotos, 0 arquivos; 13 imóveis) |
| `/api/csp`: texto inválido, 200 KB, relatório válido, GET | ✅ 204, 204, 204 (registrado), 405 |
| Log depois de tudo | ✅ só as duas violações provocadas de propósito |

## Deploy — 2026-12-07

- CI verde (run 47882069544); merge fast-forward em `deborah-moreira`; Netlify publicou em ~60 s.
- No ar: cabeçalho `Content-Security-Policy` com `report-uri /api/csp`; home, comprar, login do
  painel 200; `/keystatic` 404; `GET /api/csp` 405.
- Home e imóvel (galeria aberta, mapa do Google carregado) sem bloqueio no console e sem imagem
  quebrada.
- Acompanhamento: Netlify → Logs → Functions, procurar "Violação de CSP".
