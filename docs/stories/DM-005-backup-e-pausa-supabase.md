# DM-005 — Backup dos dados e proteção contra pausa do Supabase

Status: **Done** · publicado em produção em 2026-12-07 · Branch: `feature/dm-005-backup` · Origem: validação de 2026-12-07 (achado #6)

---

## New

### Descrição
O Supabase está no plano gratuito. Nele:
- o projeto **pausa** depois de 7 dias sem uso. O site para de mostrar imóveis atualizados e o painel e
  os formulários param de funcionar até alguém reativar o projeto manualmente;
- **não há backup** que possamos baixar. Se algo for apagado por engano (um imóvel, fotos, contatos)
  ou o projeto for perdido, não existe cópia.

### Persona
Consultora (dona dos dados) e desenvolvedor (quem mantém).

### Contexto
Hoje há 12 imóveis com cerca de 24 fotos cada, cadastrados à mão. Refazer isso levaria dias, e
contatos perdidos não voltam.

---

## Explorer (PM)

### História
Como **desenvolvedor do site**, quero uma cópia completa dos imóveis, fotos e contatos fora do
Supabase e um acesso automático que impeça a pausa, para que a consultora não perca dados nem fique
com o site parado.

### Fluxo principal
1. Uma vez por dia, o Netlify faz uma consulta leve ao Supabase (função agendada `manter-ativo`).
2. O Supabase conta isso como uso e não pausa o projeto.
3. Quando quiser fazer backup (recomendado: toda semana e depois de cadastrar imóveis), o
   desenvolvedor roda `npm run backup`.
4. O script copia as tabelas `imoveis`, `fotos` e `leads` e todas as fotos do bucket para
   `backups/`, baixando só as fotos que ainda não estão lá.
5. O desenvolvedor roda `npm run backup:conferir`, que confere se o backup está completo (toda foto
   listada no banco existe no disco com o tamanho certo).
6. O desenvolvedor guarda a pasta `backups/` em um lugar seguro e privado.

### Fluxos alternativos / exceções
- A. Supabase fora do ar na hora da função diária: a função registra erro no log do Netlify; tenta de
  novo no dia seguinte (sobram 6 dias de margem).
- B. Falha ao baixar uma foto no backup: o script termina com erro e lista as fotos que faltaram; o
  backup daquele dia fica marcado como incompleto.
- C. Variáveis do `.env.local` ausentes: o script para com mensagem clara, sem criar pasta.

### Dependências
- Arquivos: `netlify/functions/manter-ativo.mts` (novo), `scripts/backup.mjs` (novo),
  `scripts/conferir-backup.mjs` (novo), `package.json`, `.gitignore`, `docs/BACKUP.md` (novo),
  `docs/ARQUITETURA.md`
- Dados: leitura de `imoveis`, `fotos`, `leads` e do bucket `imoveis` (nada é alterado)
- Conteúdo da cliente: nenhum

### Critérios de aceite funcionais
- [x] CA1 — Existe uma função agendada diária no Netlify que consulta o Supabase (passos 1–2)
- [x] CA2 — A função responde OK quando o Supabase está no ar e registra erro quando não está (passo 1, alt. A)
- [x] CA3 — `npm run backup` grava as 3 tabelas completas em JSON e as fotos do bucket (passos 3–4)
- [x] CA4 — Um segundo backup não baixa de novo as fotos que já existem (passo 4)
- [x] CA5 — `npm run backup:conferir` aponta OK num backup completo e erro quando falta ou está corrompida uma foto (passo 5, alt. B)
- [x] CA6 — Sem as variáveis, o backup para com mensagem clara (alt. C)
- [x] CA7 — `backups/` nunca vai para o git (contém dados pessoais: LGPD) (passo 6)
- [x] CA8 — O backup só lê: nenhum dado do Supabase é alterado (todos os passos)

---

## QA Explorer

```gherkin
Funcionalidade: Backup e proteção contra pausa do Supabase

  # CA1, CA2
  Cenário: Consulta diária mantém o projeto ativo
    Dado que a função "manter-ativo" está publicada com agendamento diário
    Quando ela roda
    Então ela consulta o Supabase e registra "Supabase ativo"

  # CA2
  Cenário: Supabase fora do ar
    Dado que o Supabase não responde ou responde com erro
    Quando a função roda
    Então ela registra o erro no log do Netlify

  # CA3
  Cenário: Primeiro backup
    Dado que o .env.local tem a URL e a chave secreta
    Quando eu rodo "npm run backup"
    Então é criada a pasta backups/<data>/ com imoveis.json, fotos.json, leads.json e manifesto.json
    E cada foto do bucket é salva em backups/fotos/
    E a quantidade de linhas e de fotos bate com o Supabase

  # CA4
  Cenário: Backup seguinte é incremental
    Dado que já existe um backup com todas as fotos
    Quando eu rodo "npm run backup" de novo
    Então nenhuma foto é baixada de novo

  # CA5
  Cenário: Conferir backup completo
    Quando eu rodo "npm run backup:conferir"
    Então vejo "Backup completo"

  # CA5
  Cenário: Conferir backup com foto faltando ou corrompida
    Dado que uma foto do backup foi apagada ou alterada
    Quando eu rodo "npm run backup:conferir"
    Então vejo quais fotos estão com problema
    E o comando termina com erro

  # CA6
  Cenário: Sem variáveis de ambiente
    Dado que a chave secreta não está definida
    Quando eu rodo "npm run backup"
    Então vejo a mensagem pedindo as variáveis
    E nenhuma pasta é criada

  # CA7
  Cenário: Backup fora do git
    Quando eu rodo "git status" depois do backup
    Então a pasta backups/ não aparece

  # CA8
  Cenário: Backup só lê
    Dado as contagens de imóveis, fotos e contatos antes do backup
    Quando o backup termina
    Então as contagens no Supabase são as mesmas
```

| Critério | Cenários |
|---|---|
| CA1 | Consulta diária |
| CA2 | Consulta diária; Supabase fora do ar |
| CA3 | Primeiro backup |
| CA4 | Backup seguinte é incremental |
| CA5 | Conferir completo; Conferir com foto faltando |
| CA6 | Sem variáveis |
| CA7 | Backup fora do git |
| CA8 | Backup só lê |

---

## Tech Explorer

### Proteção contra pausa
- `netlify/functions/manter-ativo.mts`: função agendada do Netlify (`config.schedule = "@daily"`).
  Faz `GET /rest/v1/imoveis?select=id&limit=1` com a chave **pública** (lê só imóveis publicados,
  pelo RLS). Não usa a chave secreta. Resposta diferente de 2xx → `console.error` e status 500,
  que aparece no log de Functions do Netlify.
- Funções agendadas não têm URL pública em produção; só o Netlify as executa.
- Por que não deixar a cargo das visitas: as páginas usam cache (`"use cache"`), então visitas ao
  site nem sempre chegam ao banco.

### Backup
- `scripts/backup.mjs` (Node, `--env-file=.env.local`, chave secreta, só leitura):
  - tabelas lidas em páginas de 1000 linhas, ordenadas por `id`;
  - bucket listado pastas a pasta (`<imovel_id>/`), incluindo arquivos sem linha em `fotos`;
  - fotos salvas em `backups/fotos/<caminho>`. Os nomes são UUID e a foto nunca muda depois de
    enviada, então o download é incremental: só baixa se o arquivo não existe ou o tamanho difere;
  - `backups/<AAAA-MM-DD_HHMM>/manifesto.json`: data, contagens, lista de fotos com tamanho e
    SHA-256.
- `scripts/conferir-backup.mjs`: lê o manifesto mais recente (ou o informado) e confere existência,
  tamanho e SHA-256 de cada foto e se toda linha de `fotos.json` tem arquivo.
- `.gitignore`: `/backups/`.
- `docs/BACKUP.md`: como rodar, onde guardar (privado; contém dados pessoais) e como restaurar.

### Banco / cache / SEO
Nenhuma alteração de schema, cache ou SEO.

### Riscos
- A restauração completa (projeto novo do Supabase + importar os JSON + reenviar as fotos) fica
  documentada, mas **não testada** nesta história: exige um segundo projeto Supabase. Proposta de
  história futura.
- O backup depende de alguém rodar o comando. A automação (cópia diária para um armazenamento
  externo) exige escolher onde guardar dados pessoais; fica para decisão do dono do projeto.

---

## Ready

| Passo do fluxo | Critério | Cenário Gherkin | Arquivo/ação/tela |
|---|---|---|---|
| 1. Consulta diária | CA1, CA2 | Consulta diária | `netlify/functions/manter-ativo.mts` |
| 2. Supabase não pausa | CA1 | Consulta diária | Netlify → Functions (agendamento) |
| 3. Rodar backup | CA3, CA6 | Primeiro backup; Sem variáveis | `npm run backup` → `scripts/backup.mjs` |
| 4. Copiar tabelas e fotos | CA3, CA4, CA8 | Primeiro backup; Incremental; Só lê | `scripts/backup.mjs` |
| 5. Conferir | CA5 | Conferir completo; Foto faltando | `scripts/conferir-backup.mjs` |
| 6. Guardar com segurança | CA7 | Backup fora do git | `.gitignore`, `docs/BACKUP.md` |
| Alt. A Supabase fora | CA2 | Supabase fora do ar | `manter-ativo.mts` |
| Alt. B foto falhou | CA5 | Foto faltando | `backup.mjs` / `conferir-backup.mjs` |
| Alt. C sem variáveis | CA6 | Sem variáveis | `backup.mjs` |

- [x] Nenhuma célula vazia
- [x] Sem dependência de conteúdo da cliente
- [x] Pronta para desenvolvimento

---

## Code Review

- Novos: `netlify/functions/manter-ativo.mts`, `scripts/backup.mjs`, `scripts/conferir-backup.mjs`,
  `docs/BACKUP.md`. Alterados: `package.json` (scripts `backup` e `backup:conferir`), `.gitignore`
  (`/backups/`), `tsconfig.json` (inclui `**/*.mts` no typecheck), `docs/ARQUITETURA.md`.
- Ajustes feitos durante o QA:
  1. Primeiro backup levava 5 min 41 s (uma foto por vez) → 6 downloads simultâneos: 57 s.
  2. O backup incremental reaproveitava a foto local só pelo tamanho; uma foto corrompida com o
     mesmo tamanho passaria. Agora compara também o SHA-256 do backup anterior e baixa de novo se
     não bater.
- Segurança: a função diária usa só a chave pública e não tem URL pública. O backup usa a chave
  secreta só na máquina local (`.env.local`) e só lê. `backups/` fora do git (dados pessoais).
- `npm run check` verde (lint, typecheck, build).

## QA — 2026-12-07 (banco real, só leitura)

Evidências em `docs/stories/DM-005/evidencias/manual/`.

| Cenário | Resultado | Evidência |
|---|---|---|
| Primeiro backup | ✅ 13 imóveis, 305 linhas de fotos, 1 contato, 305 arquivos do bucket (~39 MB), 57 s | `01-primeiro-backup.txt` |
| Conferir backup completo | ✅ "Backup completo." | `02-conferir-completo.txt` |
| Backup seguinte é incremental | ✅ 0 fotos baixadas, 7 s | `03-segundo-backup-incremental.txt` |
| Foto alterada (1 byte, mesmo tamanho) e foto apagada | ✅ conferir lista as 2 e termina com erro (exit 1) | `04-conferir-com-problema.txt` |
| Novo backup repara | ✅ baixa só as 2; conferir volta a "Backup completo." | `05-backup-repara.txt` |
| Sem variáveis | ✅ mensagem clara, exit 1, nenhuma pasta nova | `06-sem-variaveis.txt` |
| Backup fora do git | ✅ `backups/` ignorado (`.gitignore:23`) | `07-git-status.txt` |
| Backup só lê | ✅ contagens antes e depois iguais (13 / 305 / 1) | `00-contagens-antes.txt`, `08-contagens-depois.txt` |
| Função diária com Supabase no ar | ✅ "Supabase ativo", 200 (rodada localmente) | `09-manter-ativo-ok.txt` |
| Função diária sem rede (a internet caiu durante o teste) | ✅ registra o erro, 500 | `10-manter-ativo-sem-rede.txt` |
| Função diária sem variáveis | ✅ registra o erro, 500 | `11-manter-ativo-sem-variaveis.txt` |
| Função aparece agendada no Netlify (CA1) | ✅ Netlify → Cloud compute → Functions: `manter-ativo` com selo "Scheduled", criada às 11:13 do deploy `e2829b3`, próxima execução às 21:00 | print do painel do Netlify (conferido pelo dono do projeto) |
| Restauração completa | ⏳ fora do escopo (precisa de um 2º projeto Supabase); passos em `docs/BACKUP.md` | — |

