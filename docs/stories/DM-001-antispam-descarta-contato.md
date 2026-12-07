# DM-001 — Antispam não pode descartar contato real

Status: **Done** · publicado em produção em 2026-12-07 · Branch: `fix/dm-001-antispam` · Origem: validação de 2026-12-07 (achado #3)

---

## New

### Descrição
Os formulários do site (interesse no imóvel, contato e anuncie) tratam como robô quem envia em menos
de 3 s e respondem "sucesso" sem gravar nada. O relógio dos 3 s começa no primeiro toque no
formulário (é quando ele fica interativo), não quando a página abre. Quem usa o preenchimento
automático do navegador envia em menos de 3 s depois do primeiro toque e perde o contato sem saber.

### Persona
Visitante (comprador, locatário ou proprietário) e, indiretamente, a consultora.

### Contexto
Reproduzido no site publicado em 2026-12-07: envio logo após o primeiro toque → "Recebemos o seu
contato." → nada no banco. Cada contato perdido é um cliente que acha que foi atendido.

---

## Explorer (PM)

### História
Como **visitante**, quero que meu contato chegue à consultora mesmo quando preencho o formulário
rápido (com preenchimento automático), para ser atendido.

### Contexto e motivação
O antispam existe para barrar robôs sem captcha. Ele deve continuar barrando robôs, mas nunca pode
dar falso "sucesso" a uma pessoa.

### Fluxo principal
1. Visitante abre a página (imóvel, contato ou anuncie).
2. Lê a página e preenche o formulário, inclusive com preenchimento automático, e envia.
3. Se passou pelo menos 3 s desde que a página abriu, o contato é validado e gravado normalmente.
4. A consultora vê o contato em `/painel/contatos`.

### Fluxos alternativos / exceções
- A. Envio em menos de 3 s desde que a página abriu: o site **não** finge sucesso; mostra
  "Confira seus dados e toque em Enviar novamente." e mantém o que foi digitado. No segundo envio, o
  contato é gravado.
- B. Campo invisível (honeypot) preenchido: continua respondendo sucesso falso sem gravar (só robô
  preenche esse campo).
- C. Dados inválidos: erros por campo (sem mudança).

### Dependências
- Arquivos: `src/lib/leads.ts`, `src/app/acoes.ts`, `src/components/form/Campos.tsx`,
  `src/components/imovel/FormInteresse.tsx`, `FormContato.tsx`, `FormAnuncie.tsx`
- Dados: tabela `leads` (sem mudança de schema)
- Conteúdo da cliente: nenhum

### Critérios de aceite funcionais
- [x] CA1 — O tempo mínimo é contado a partir da abertura da página, não do primeiro toque no formulário (passos 1–2)
- [x] CA2 — Envio válido depois de 3 s da abertura grava o lead e mostra sucesso (passo 3)
- [x] CA3 — O lead gravado aparece em `/painel/contatos` (passo 4)
- [x] CA4 — Envio antes de 3 s mostra a mensagem de reenvio, mantém os valores e não grava (alt. A)
- [x] CA5 — Reenvio após a mensagem grava o lead (alt. A)
- [x] CA6 — Honeypot preenchido continua com sucesso falso sem gravar (alt. B)
- [x] CA7 — Vale para os 3 formulários: interesse, contato e anuncie

### Referência visual
Mensagem de erro geral que os formulários já exibem (`AlertaErro` / bloco de `estado.mensagem`).

---

## QA Explorer

```gherkin
Funcionalidade: Antispam que não descarta contato real
  Como visitante
  Quero que meu contato chegue mesmo preenchendo rápido
  Para ser atendido pela consultora

  Contexto:
    Dado que estou numa página com formulário (imóvel, contato ou anuncie)

  # CA1, CA2
  Cenário: Preenchimento automático rápido depois de ler a página
    Dado que a página abriu há mais de 3 segundos
    E eu ainda não toquei no formulário
    Quando eu preencho tudo com o preenchimento automático e envio em menos de 3 segundos
    Então vejo "Recebemos o seu contato."
    E o lead fica gravado

  # CA3
  Cenário: Contato aparece no painel
    Dado que enviei um contato válido
    Quando a consultora abre /painel/contatos
    Então o contato aparece como "Novo"

  # CA4
  Cenário: Envio rápido demais desde a abertura da página
    Dado que a página abriu há menos de 3 segundos
    Quando eu envio o formulário válido
    Então vejo "Confira seus dados e toque em Enviar novamente."
    E os valores digitados continuam nos campos
    E nenhum lead é gravado

  # CA5
  Cenário: Reenvio depois do aviso
    Dado que recebi o aviso de reenvio
    Quando eu toco em Enviar de novo
    Então vejo "Recebemos o seu contato."
    E o lead fica gravado

  # CA6
  Cenário: Robô preenche o campo invisível
    Dado que o campo invisível "site" veio preenchido
    Quando o formulário é enviado
    Então a resposta é de sucesso
    E nenhum lead é gravado

  # Borda
  Cenário: Envio sem o horário de abertura (chamada direta à ação, sem JavaScript)
    Dado que o campo "inicio" não foi enviado ou é inválido
    Quando o formulário é enviado
    Então vejo a mensagem de reenvio
    E nenhum lead é gravado

  # Sem regressão
  Cenário: Dados inválidos
    Dado que a página abriu há mais de 3 segundos
    Quando envio com e-mail inválido
    Então vejo os erros por campo e nenhum lead é gravado

  # CA7: os cenários acima valem para interesse, contato e anuncie
```

| Critério | Cenários |
|---|---|
| CA1 | Preenchimento automático rápido |
| CA2 | Preenchimento automático rápido; Reenvio |
| CA3 | Contato aparece no painel |
| CA4 | Envio rápido demais; Envio sem horário |
| CA5 | Reenvio depois do aviso |
| CA6 | Robô preenche o campo invisível |
| CA7 | Todos, nos 3 formulários |

---

## Tech Explorer

### Arquivos impactados
- `src/lib/leads.ts`: `pareceSpam` vira `verificarSpam(dados)` com 3 resultados: `"robo"` (honeypot),
  `"rapido"` (menos de 3 s desde a abertura da página, ou medição ausente/inválida) e `null` (ok).
- `src/app/acoes.ts`: nas 3 ações, `"robo"` → `{ status: "ok" }` (como hoje); `"rapido"` →
  `{ status: "erro", mensagem: REENVIAR, valores }`. A checagem passa a vir **depois** da validação
  dos campos, para a pessoa ver primeiro os erros reais.
- `src/components/form/Campos.tsx`: `useAntispam` envia `decorrido = performance.now()` (ms desde o
  início da navegação, medido pelo próprio navegador) no lugar do horário gravado no `useEffect`.
- `src/components/imovel/FormInteresse.tsx`: usa `useAntispam` e `<Honeypot />` em vez das cópias próprias.

### Server actions
Sem ação nova. As 3 ações existentes (`enviarAnuncio`, `enviarContato`, `enviarInteresse`) passam a
retornar o erro de reenvio no caso `"rapido"`. Continuam públicas; validação no servidor sem mudança.

### Banco / cache / SEO / Storage
Nenhum impacto.

### Por que `performance.now()`
Mede o tempo desde o início da navegação da página, pelo relógio interno do navegador. Não depende da
hidratação preguiçosa do Next nem de o relógio do celular estar certo (não há comparação entre o
relógio do aparelho e o do servidor). Em navegação interna do site (sem recarregar) a contagem segue
desde a primeira página aberta, o que deixa a checagem mais branda; aceitável, porque robô abre a
página direto.

### Estimativa
1 h (código) + 1 h (QA nos 3 formulários).

### Riscos
- O valor vem do navegador; um robô pode falsificá-lo. Isso já valia antes: a checagem de tempo só
  barra robôs simples e o honeypot continua sendo a barreira principal. Limite por IP fica para outra
  história, se aparecer spam.

---

## Ready

| Passo do fluxo | Critério | Cenário Gherkin | Arquivo/ação/tela |
|---|---|---|---|
| 1. Abre a página | CA1 | Preenchimento automático rápido | `Campos.tsx` (`useAntispam` com `performance.now()`) |
| 2. Preenche e envia | CA1, CA2 | Preenchimento automático rápido | `useAntispam` → ações em `acoes.ts` |
| 3. Validado e gravado | CA2 | Preenchimento automático rápido; Reenvio | `verificarSpam` + `enviarLead` |
| 4. Consultora vê | CA3 | Contato aparece no painel | `/painel/contatos` (sem mudança) |
| Alt. A rápido demais | CA4, CA5 | Envio rápido demais; Reenvio; Envio sem horário | `acoes.ts` (mensagem `REENVIAR`) |
| Alt. B honeypot | CA6 | Robô preenche o campo invisível | `verificarSpam` → `"robo"` |
| Alt. C inválido | — (sem mudança) | Dados inválidos | `validarContato` |
| 3 formulários | CA7 | todos | `FormInteresse`, `FormContato`, `FormAnuncie` |

- [x] Nenhuma célula vazia
- [x] Sem dependência de conteúdo da cliente
- [x] Pronta para desenvolvimento

---

## Code Review

- Diff: `leads.ts`, `acoes.ts`, `Campos.tsx`, `FormInteresse.tsx`, `FormContato.tsx`, `FormAnuncie.tsx`.
- Achados durante o QA e corrigidos na mesma branch (necessários para o CA5, "reenviar funciona"):
  1. Depois de qualquer erro, o React limpa o formulário: a caixa de consentimento (LGPD) voltava
     desmarcada e o reenvio falhava. `validarContato` agora devolve `consentimento` e os 3 formulários
     remarcam a caixa.
  2. `<select>` não reaplica `defaultValue` depois da limpeza: "Tipo de imóvel" (anuncie) voltava vazio
     e "Assunto" (contato) voltava para "Quero comprar" **sem aviso**, gravando o assunto errado.
     Corrigido com `key` no select. No interesse, a opção "Quero" também é mantida.
- Segurança: ações continuam públicas, validação no servidor sem mudança, honeypot mantido, nenhum
  segredo novo. S1–S4 sem impacto.
- `npm run check` verde (lint, typecheck, build).

## QA — 2026-12-07 (localhost, banco real, leads marcados `TESTE DM-001`)

Envio "rápido" simulado trocando `performance.now()` por 1,2 s só no instante do envio. Os demais
envios são reais.

| Cenário | Formulário | Resultado | Evidência |
|---|---|---|---|
| Preenchimento automático e envio logo após o 1º toque (o bug) | contato | ✅ "Mensagem enviada", lead gravado | banco: `TESTE DM-001 autofill` |
| Envio rápido demais | contato | ✅ aviso de reenvio, valores e consentimento mantidos, nada gravado | `manual/01-contato-envio-rapido-pede-reenvio.jpg` |
| Reenvio depois do aviso | contato | ✅ lead gravado | `manual/02-contato-reenvio-gravado.jpg`, banco |
| Envio rápido + reenvio | interesse (DM012) | ✅ aviso; "Fazer uma proposta" mantido; reenvio gravado com Interesse = "Fazer uma proposta" | `manual/03-interesse-envio-rapido-pede-reenvio.jpg`, banco |
| Envio rápido + reenvio | anuncie | ✅ aviso; finalidade, tipo e bairro mantidos; reenvio gravado com todos os extras | `manual/04-anuncie-envio-rapido-pede-reenvio.jpg`, banco |
| Robô preenche o campo invisível | contato | ✅ "sucesso" falso, nada gravado | banco (sem `TESTE DM-001 robo`) |
| Dados inválidos | contato | ✅ "Informe um e-mail válido.", assunto "Quero alugar" e consentimento mantidos, nada gravado | banco (sem `TESTE DM-001 invalido`) |
| Envio sem a medição de tempo | — | ✅ por leitura de código: `Number(null)` = 0 → `"rapido"` (aviso, nada gravado) | — |
| Contato aparece em `/painel/contatos` (CA3) | — | ✅ conferido pelo dono do projeto no painel em produção (4 contatos de teste visíveis) | — |

Leads de teste no banco: `TESTE DM-001 contato`, `TESTE DM-001 autofill`, `TESTE DM-001 interesse`,
`TESTE DM-001 anuncie` (e-mail `teste.dm001@example.com`). Apagados em 2026-12-07, depois de conferido o CA3.

