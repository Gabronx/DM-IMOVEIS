# DM-010 — Dados reais da empresa

Status: **Done** · Publicado em 2026-12-08 (`deborah-moreira`, commits `fd00b01` e `b6a0aad`) · Branch: `feature/dm-010-dados-empresa` · Origem: resposta da equipe da DM em 2026-12-08

---

## New

### Descrição
O site estava no ar com dados provisórios: CRECI e endereço fictícios, redes da conta pessoal da
consultora, sem e-mail e com "CNPJ a preencher" nos termos e na privacidade. A equipe da DM mandou os
dados reais.

### Persona
Visitante (confia no que vê), consultora (dados certos), dono do site (Google e LGPD).

---

## Explorer (PM)

### Critérios de aceite
- [x] CA1 — CRECI e endereço reais no lugar dos fictícios (contato, rodapé, menu, página do imóvel, dados estruturados)
- [x] CA2 — E-mail de contato e "atendimento com hora marcada" na página de contato
- [x] CA3 — Redes da empresa (@dmimoveiscuritiba: Instagram e Facebook); X removido
- [x] CA4 — Termos e privacidade com razão social e CNPJ; e-mail para pedidos de LGPD
- [x] CA5 — CNPJ no rodapé
- [x] CA6 — Equipe do painel: Deborah e Nicole, com os WhatsApps de cada uma
- [x] CA7 — WhatsApp do site: (41) 99996-0040, da Deborah (o antigo 99162-6992 não é da equipe)
- [x] CA8 — CRECI/PR 50705 (único informado); CEP 81150-313
- [x] CA9 — Nicole: "Consultora Imobiliária", sem foto (inicial "N")
- [x] CA10 — Privacidade, item 6: prazos de retenção definidos

Fora desta história: logo e domínio (não chegaram; não há e-mail profissional, fica o Gmail); avisos por
WhatsApp e e-mail (DM-002).

### Prazos de retenção (decisão 2026-12-08)
Pedido: um prazo que não dê problema e funcione no longo prazo.
- Contatos que não viraram negócio: até 2 anos depois do último contato.
- Dados de negociações: no mínimo 5 anos depois do fim (Lei 9.613/1998, prevenção à lavagem de dinheiro no setor
  imobiliário, e prazos legais de guarda).
- Dados de navegação: no máximo 14 meses (prazo configurado no GA4).

Para cumprir o que a política promete: configurar a retenção do GA4 em 14 meses quando a conta for criada, e apagar
(ou anonimizar) os contatos antigos do painel. Isso vira uma tarefa futura (limpeza automática de leads com mais de 2 anos).

### Cuidados
- O contrato social veio com CPF, CNH e endereço residencial da sócia. Nada disso vai para o site nem para o repositório.
- A marca do site continua "DM Consultoria Patrimonial"; o nome fantasia do CNPJ é
  "DM Consultoria Imobiliária e de Investimentos". Aparece como razão social nos termos e na privacidade.
- Facebook: o link de compartilhamento enviado redireciona para `profile.php?id=61575084123868`, usado no site.

---

## QA — 2026-12-08 (local)

| Página | Resultado |
|---|---|
| Contato | ✅ telefone, e-mail, endereço com bairro, "Sempre com hora marcada", @dmimoveiscuritiba, CRECI/PR 50705, mapa no endereço novo |
| Privacidade | ✅ razão social, CNPJ, CRECI e endereço; e-mail de LGPD no item 8 |
| Termos | ✅ razão social, CNPJ e CRECI; nenhum "a preencher" |
| Rodapé (celular) | ✅ CNPJ no fim; e-mail quebra em vez de vazar a coluna |
| Home (dados estruturados) | ✅ endereço com bairro, e-mail e redes novas em `sameAs` |
| `tsc` e `eslint` | ✅ sem erros |
| Contato, 2ª rodada | ✅ (41) 99996-0040 no telefone e no botão do WhatsApp; CEP 81150-313 |
| Privacidade, 2ª rodada | ✅ item 6 com os prazos; nenhum "pendente"; atualização 8 de dezembro de 2026 |

## Deploy — 2026-12-08
CI verde (run 48065705380). Merge `--ff-only` em `deborah-moreira` e deploy no Netlify.
No ar: contato, privacidade, termos, home, sobre e página de imóvel com (41) 99996-0040, CRECI/PR 50705, CNPJ,
CEP e @dmimoveiscuritiba; nenhuma ocorrência de 99162-6992, 12345-F, Matheus Leme, deborahmoreiraa ou "a preencher".
