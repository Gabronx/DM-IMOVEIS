# DM-011 — Limpeza automática de contatos antigos (e ajuste do Analytics)

Status: **Done** · Publicado em 2026-12-08 (`39b9954`) · Branch: `feature/dm-011-retencao-lancamento` · Origem: prazos de retenção da DM-010 e pendência do GA4 (2026-12-08)

---

## New

### Descrição
A política de privacidade (item 6) promete guardar contatos que não viraram negócio por até 2 anos depois
do último contato. Nada fazia isso acontecer: os contatos ficariam no banco para sempre.
Junto: o GA4 faz um envio extra para `www.google.com/g/collect` que a CSP bloqueava.

### Persona
Visitante (dados apagados como prometido), consultora (cumpre a LGPD sem fazer nada à mão).

---

## Explorer (PM)

### Critérios de aceite
- [x] CA1 — Toda segunda-feira, uma função agendada do Netlify apaga os contatos de quem não manda nada há mais de 2 anos
- [x] CA2 — "Último contato" é por pessoa: mesmo e-mail (sem diferenciar maiúsculas) ou mesmo telefone (com ou sem +55) com contato recente mantém os antigos
- [x] CA3 — O resultado vai para o log (Netlify → Logs → Functions → limpar-contatos); erro não apaga nada pela metade sem registro
- [x] CA4 — CSP libera `www.google.com` e `www.google.com.br` em `img-src` e `connect-src` (envio extra do GA4)
- [x] CA5 — No ar: a função aparece em Netlify → Functions como agendada; o GA4 sem violação de CSP no console

### Fora
- Dados de negócios fechados (contratos, documentos) não ficam no painel; guardar por 5 anos é com a DM.
- Dados do GA4: o próprio Google apaga depois de 14 meses (configurado).

### Tech
- `netlify/functions/limpar-contatos.mts`: REST do Supabase com a chave secreta; busca os contatos antes do
  limite, os recentes (e-mail e telefone), apaga em lotes de 100. Agenda `0 6 * * 1` (segunda, 3h em Curitiba).
- Função pura `contatosParaApagar` separada para teste.

---

## QA — 2026-12-08 (local)
| Item | Resultado |
|---|---|
| Seleção: e-mail igual com maiúscula/espaço; telefone igual com +55; pessoa sem contato recente | ✅ só a última é apagada |
| Data limite | ✅ 08/12/2026 → 08/12/2024; 29/02/2028 → 01/03/2026 |
| Função contra o Supabase real (com a chave nova) | ✅ 200, "nenhum contato com mais de 2 anos" (nada apagado) |

## Deploy — 2026-12-08
CI verde (run 48117284032). Merge `--ff-only` em `deborah-moreira`; no ar, o cabeçalho CSP já traz `www.google.com` e
`www.google.com.br`. Netlify → Cloud compute → Functions: `limpar-contatos` com selo Scheduled, próxima execução segunda 14/12 às 3h (conferido pelo usuário).
