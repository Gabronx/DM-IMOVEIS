# DM-002 — Aviso de novo contato para a consultora

Status: **In Progress** (no ar desde 2026-12-08; senha de app cadastrada; falta só a DM confirmar que recebe os avisos) · Branch: `feature/dm-002-aviso-contato` · Origem: validação de 2026-12-07 (prioridade alta)

---

## New

### Descrição
Hoje o contato enviado pelo site só aparece no painel: a Deborah só fica sabendo se abrir o painel.
A equipe pediu aviso **por WhatsApp e por e-mail ao mesmo tempo** (resposta de 2026-12-08).

### Persona
Consultora (responder rápido), visitante (ser atendido logo).

---

## Explorer (PM)

### Decisão de escopo
- **E-mail pelo próprio Gmail da DM** (decisão do usuário, 2026-12-08): ela já usa o Gmail e não vamos usar o
  Resend. O site envia por SMTP do Google com uma senha de app; o aviso sai de e chega em `dmconsultimobiliaria@gmail.com`.
- **WhatsApp automático: fora** (decisão do usuário): o volume é pequeno e não justifica a API oficial; a DM vai usar o
  WhatsApp Business no celular. O e-mail traz o botão "Responder no WhatsApp" com a conversa pronta.

### Critérios de aceite
- [x] CA1 — Cada contato (interesse no imóvel, contato, anuncie) gera um e-mail para `dmconsultimobiliaria@gmail.com`
- [x] CA2 — O e-mail traz os dados, botão "Responder no WhatsApp" (com saudação pronta) e "Ver no painel"; "Responder" vai para o e-mail do visitante
- [x] CA3 — Falha no aviso **não** mostra erro ao visitante (o contato já está salvo no painel; antes o erro fazia o visitante reenviar e duplicar). Falha vai para o log
- [x] CA4 — Falha ao gravar no banco continua mostrando erro ao visitante (ele pode tentar de novo)
- [x] CA5 — Conteúdo enviado pelo visitante é escapado no HTML do e-mail
- [x] CA6 — Senha de app do Gmail criada e cadastrada no Netlify (manual, usuário; 2026-12-08)
- [ ] CA7 — Teste no ar: contato TESTE chega no Gmail da DM. O log de 2026-12-08 mostra "e-mail aceito pelo Gmail" com Message-ID; falta a DM confirmar a caixa de entrada. Não enviar novos testes pelo site no ar (pedido do usuário, 2026-12-09)
- ~~CA8 — Aviso por WhatsApp~~ fora do escopo (decisão do usuário)

### Tech
- `src/lib/leads.ts`: grava no banco primeiro (`await`); depois avisos com `Promise.allSettled`.
- E-mail: `nodemailer` 10.6 (versões ≤ 10.1.3 têm alerta de segurança no `npm audit`) com `service: "gmail"`
  (smtp.gmail.com:465), limites de tempo de 10–15 s para o formulário não ficar preso.
- Variáveis: `LEADS_GMAIL_USUARIO`, `LEADS_GMAIL_SENHA_APP` (segredo) e, opcional, `LEADS_EMAIL_PARA`.
- A senha de app exige a verificação em duas etapas ligada na conta Google. Limite do Gmail: 500 envios por dia.
- Domínio `dmconsultimoveis.com.br`: registrado no registro.br (vence em 26/02/2028), hoje aponta para um site na
  Vercel e não tem e-mail (sem MX). A troca para o site novo é a história de lançamento, separada desta.

---

## QA — 2026-12-08 (local)
| Item | Resultado |
|---|---|
| `tsc` e `eslint` | ✅ |
| E-mail gerado (contato de interesse com `<b>` no nome e quebra de linha) | ✅ nome escapado, quebra vira `<br>`, botões com `wa.me/5541988887777` e `/painel/contatos` |
| SMTP do Gmail com senha falsa | ✅ Google recusa em 1,7 s (`535 Username and Password not accepted`); sem banco, o erro chega ao formulário |
| `npm run build` | ✅ |
| Telefone → WhatsApp | ✅ `(41) 98888-7777` e `+55 41 98888-7777` → `5541988887777`; número inválido → sem botão |
