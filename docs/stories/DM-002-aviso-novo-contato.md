# DM-002 — Aviso de novo contato para a consultora

Status: **In Progress** · Branch: `feature/dm-002-aviso-contato` · Origem: validação de 2026-12-07 (prioridade alta)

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
- **Etapa 1 (esta entrega): e-mail.** O envio via Resend já existia no código, mas sem configuração.
- **Etapa 2: WhatsApp.** Depende de escolher o caminho (API oficial da Meta ou serviço não oficial); decisão com o usuário.

### Critérios de aceite
- [x] CA1 — Cada contato (interesse no imóvel, contato, anuncie) gera um e-mail para `dmconsultimobiliaria@gmail.com`
- [x] CA2 — O e-mail traz os dados, botão "Responder no WhatsApp" (com saudação pronta) e "Ver no painel"; "Responder" vai para o e-mail do visitante
- [x] CA3 — Falha no aviso **não** mostra erro ao visitante (o contato já está salvo no painel; antes o erro fazia o visitante reenviar e duplicar). Falha vai para o log
- [x] CA4 — Falha ao gravar no banco continua mostrando erro ao visitante (ele pode tentar de novo)
- [x] CA5 — Conteúdo enviado pelo visitante é escapado no HTML do e-mail
- [ ] CA6 — Conta do Resend criada e chave cadastrada no Netlify (manual, usuário)
- [ ] CA7 — Teste no ar: contato TESTE chega no Gmail da DM
- [ ] CA8 — Aviso por WhatsApp (etapa 2)

### Tech
- `src/lib/leads.ts`: grava no banco primeiro (`await`); depois avisos com `Promise.allSettled`.
- Sem domínio, o Resend só envia de `onboarding@resend.dev` para o e-mail dono da conta: a conta precisa ser criada
  com `dmconsultimobiliaria@gmail.com`. Com domínio, verificar o domínio no Resend e preencher `LEADS_EMAIL_DE`.
- Plano gratuito do Resend: 3.000 e-mails/mês, 100/dia — sobra para o volume de contatos.

---

## QA — 2026-12-08 (local)
| Item | Resultado |
|---|---|
| `tsc` e `eslint` | ✅ |
| E-mail gerado (contato de interesse com `<b>` no nome e quebra de linha) | ✅ nome escapado, quebra vira `<br>`, botões com `wa.me/5541988887777` e `/painel/contatos` |
| Telefone → WhatsApp | ✅ `(41) 98888-7777` e `+55 41 98888-7777` → `5541988887777`; número inválido → sem botão |
