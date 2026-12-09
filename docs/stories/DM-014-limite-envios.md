# DM-014 — Limite de envios nos formulários e tamanho dos campos

Status: **Done** (2026-12-09) · Branch: `feature/dm-014-limite-envios` · Origem: validação Staff de 2026-12-08 (achados 1 e 2)

## Problema
- O antispam era só o campo invisível + 3 s de espera: um robô simples passa. Cada envio grava um contato e,
  com a DM-002, manda um e-mail pela conta Gmail da DM (limite do Google: 500/dia; estourar bloqueia a conta).
- Nome, e-mail e telefone não tinham tamanho máximo (~1 MB por campo).

## Critérios de aceite
- [x] CA1 — No máximo 8 envios por hora do mesmo endereço de internet, somando os 3 formulários; o 9º recebe
  "Recebemos vários envios seus em pouco tempo. Aguarde alguns minutos ou fale pelo WhatsApp."
- [x] CA2 — O IP não é guardado: só um código SHA-256 com sal secreto (Netlify Blobs, loja `limite-formularios`)
- [x] CA3 — Falha do contador não bloqueia ninguém (perder contato real é pior) e vai para o log
- [x] CA4 — Teto de avisos por e-mail: acima de 30 contatos/hora ou 300/24 h, o contato é gravado mas o e-mail
  pausa (log "[lead] aviso por e-mail pausado")
- [x] CA5 — Nome até 120, e-mail até 160, telefone de 10 a 15 dígitos (até 30 caracteres)
- [x] CA6 — No ar: um envio TESTE mostra "[limite] envio 1/8" no log (prova de que o contador funciona no Netlify). Conferido em 2026-12-09: `Dec 8, 07:09:33 PM INFO [limite] envio 1/8 nesta hora (df468ce4)`

## Tech
- `src/lib/limite.ts` (`dentroDoLimite`, `registrarEnvio`), chamado em `src/app/acoes.ts` depois do antispam.
- `@netlify/blobs` **8.2.0 exato**: a linha 9+ traz 56 pacotes (inclusive binários nativos); a 8.2 não tem dependências.
- Teto de e-mail em `src/lib/leads.ts` (`emailLiberado`), contando os contatos gravados.

## QA — 2026-12-08 (local)
| Item | Resultado |
|---|---|
| 10 envios do mesmo IP (servidor Blobs local) | ✅ 8 aceitos, 9º e 10º recusados |
| Outro IP na mesma hora | ✅ aceito (1/8) |
| Nome de 1 MB / e-mail de 206 caracteres / telefone de 40 dígitos | ✅ recusados com mensagem no campo |
| Telefone com `+55` e com máscara | ✅ aceitos |
| `tsc` e `eslint` | ✅ |
