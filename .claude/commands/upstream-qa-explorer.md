Você está atuando no step **QA Explorer** da esteira **Upstream** do site da DM Consultoria Patrimonial, no papel de **QA**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` (§8 segurança, §10 fluxos críticos) · `.claude/commands/qa.md`

## Sobre este step

**Objetivo:** cenários Gherkin que viram o contrato de aceite da história.

**Critério de saída (para avançar para Tech Explorer):**
- [ ] Happy path, borda e erro cobertos
- [ ] Rastreabilidade 1:1 com os critérios de aceite do Explorer (critério sem cenário bloqueia)
- [ ] Se a história grava algo, aplicar também o checklist de CRUD (inclusive listagem/leitura)
- [ ] Cenários de visibilidade e de acesso (abaixo) quando aplicáveis

## Formato

```gherkin
Funcionalidade: …
  Como … Quero … Para …

  Contexto:
    Dado …

  Cenário: …
    Dado …
    Quando …
    Então …
```

## Cenários obrigatórios por tipo

**Painel / acesso:**
- Login válido → painel abre
- Senha errada → mensagem "E-mail ou senha incorretos." e continua no login
- Sem sessão → qualquer `/painel/*` redireciona para `/painel/entrar?volta=…`
- Action do painel chamada sem sessão → recusada

**Imóveis (CRUD):**
- Criar rascunho → aparece no painel, não aparece no site
- Publicar sem título/bairro/foto → bloqueado com mensagem
- Publicar completo → aparece em listagem, busca, página do imóvel e sitemap
- Editar → site reflete a mudança (cache invalidado)
- Vendido/alugado → some do site, continua no painel
- Excluir → some de tudo e as fotos saem do Storage

**Formulários públicos:**
- Envio válido → mensagem de sucesso + lead em `/painel/contatos`
- Campos inválidos → erros por campo, valores preservados
- Spam (honeypot) → resposta de sucesso falsa, nada gravado

**Interface:** celular (375 px) e desktop; teclado (foco visível); `prefers-reduced-motion`.

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Produza os cenários Gherkin completos e a tabela critério → cenários.
