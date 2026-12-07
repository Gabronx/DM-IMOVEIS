# DM-007 — Ajustes de segurança (hardening)

Status: **Done** · Publicado em 2026-12-07 (`deborah-moreira`, commit `19ba418`) · Origem: validação de 2026-12-07
(achados #9, #10, #11 e #12)

---

## New

### Descrição
Quatro pontos de baixo risco que a validação encontrou:
1. O site responde `X-Powered-By: Next.js` (entrega a tecnologia de graça a quem procura falhas) e
   não tem **Content-Security-Policy** (a lista de origens de onde a página pode carregar scripts,
   imagens e mapas; é a principal defesa do navegador contra script injetado).
2. Os dados estruturados para o Google (JSON-LD) vão para dentro de um `<script>` com
   `JSON.stringify`. Um título com `</script>` fecharia o bloco e o resto viraria HTML da página.
   Só a consultora logada escreve esses textos, por isso o risco é baixo.
3. `/keystatic` abre em produção com um texto desatualizado ("ligar o painel ao GitHub…").
4. Dois cliques rápidos em "+" no painel podem tentar criar dois imóveis com o mesmo código
   `DMxxx`. O segundo falha por código repetido e a consultora vê uma tela de erro.
5. (Achado no QA do painel) Excluir um imóvel ou uma foto apagava a linha do banco, mas o arquivo
   ficava no Storage: a sessão da consultora não tem a permissão de leitura que o Storage exige para
   apagar, e o `remove()` não acusava erro. Os arquivos órfãos ocupavam a cota do plano gratuito.

### Persona
Visitante (protegido pela CSP), consultora (painel sem erro), desenvolvedor.

---

## Explorer (PM)

### História
Como **dono do site**, quero fechar as pequenas brechas encontradas na validação, para reduzir a
superfície de ataque sem mudar nada do que o visitante e a consultora veem.

### Fluxo principal
1. Toda resposta do site sai sem `X-Powered-By`.
2. Toda página sai com o cabeçalho `Content-Security-Policy-Report-Only`: o navegador avisa no
   console se algo sair da lista, mas **não bloqueia nada** (primeiro observar, depois ativar).
3. Home e página de imóvel continuam com os dados estruturados válidos, com `<` escapado.
4. `/keystatic` e `/api/keystatic` respondem 404 em produção.
5. "+" no painel cria o rascunho com o próximo código livre, mesmo com cliques seguidos.

### Fluxos alternativos / exceções
- A. Em desenvolvimento (`npm run dev`), o Keystatic continua funcionando e a CSP não é enviada.
- B. Código já usado no "+": tenta o próximo, até 3 vezes; depois mostra o erro.

### Critérios de aceite funcionais
- [x] CA1 — Nenhuma resposta tem `X-Powered-By` (passo 1)
- [x] CA2 — Toda página tem `Content-Security-Policy-Report-Only` com as origens usadas pelo site (passo 2)
- [x] CA3 — Navegando pelas páginas públicas num build de produção, o console não mostra nenhuma violação da CSP (passo 2)
- [x] CA4 — O JSON-LD da home e do imóvel continua válido e não contém `<` literal (passo 3)
- [x] CA5 — `/keystatic` e `/api/keystatic` respondem 404 em produção (passo 4)
- [x] CA6 — Em desenvolvimento o Keystatic continua abrindo (alt. A)
- [x] CA7 — Código repetido no "+" é resolvido com o próximo código (passo 5, alt. B)
- [x] CA8 — Nada muda visualmente no site
- [x] CA9 — Painel logado (início, editor, fotos, ações do card, contatos, excluir) sem violação da CSP
- [x] CA10 — Excluir foto ou imóvel apaga também o arquivo do Storage

---

## QA Explorer

```gherkin
Funcionalidade: Ajustes de segurança

  # CA1, CA2
  Cenário: Cabeçalhos em produção
    Quando eu peço qualquer página do site publicado
    Então a resposta não tem "X-Powered-By"
    E tem "Content-Security-Policy-Report-Only"

  # CA3, CA8
  Cenário: Páginas públicas sem violação
    Dado um build de produção rodando localmente
    Quando eu visito home, comprar, alugar, um imóvel (com mapa e galeria), sobre, anuncie, contato,
      termos, privacidade e o login do painel
    Então o console não mostra violação de Content Security Policy
    E as páginas aparecem como antes

  # CA4
  Cenário: JSON-LD escapado
    Quando eu leio o JSON-LD da home e de um imóvel
    Então ele é um JSON válido
    E não contém o caractere "<"

  # CA4
  Cenário: Título com </script>
    Dado um texto "</script><script>alert(1)</script>"
    Quando ele passa pelo escape do JSON-LD
    Então o resultado não contém "</script>"
    E JSON.parse devolve o texto original

  # CA5
  Cenário: Keystatic em produção
    Quando eu abro /keystatic e /api/keystatic/qualquer-coisa em produção
    Então recebo 404

  # CA6
  Cenário: Keystatic em desenvolvimento
    Dado "npm run dev"
    Quando eu abro /keystatic
    Então o editor do Keystatic carrega

  # CA7
  Cenário: Código repetido no "+"
    Dado que o próximo código calculado já foi usado por outro clique
    Quando o rascunho é criado
    Então ele recebe o código seguinte, sem tela de erro
```

| Critério | Cenários |
|---|---|
| CA1, CA2 | Cabeçalhos em produção |
| CA3, CA8 | Páginas públicas sem violação |
| CA4 | JSON-LD escapado; Título com `</script>` |
| CA5 | Keystatic em produção |
| CA6 | Keystatic em desenvolvimento |
| CA7 | Código repetido no "+" |

---

## Tech Explorer

- `next.config.ts`:
  - `poweredByHeader: false`;
  - `Content-Security-Policy-Report-Only` só no build de produção (em dev o React usa `eval` e o
    Keystatic carrega coisas próprias). Origens: Supabase (`*.supabase.co`, inclusive `wss:` do
    painel), Google Maps (iframe), Google Analytics/Tag Manager e Meta Pixel (só carregam depois do
    aceite de cookies e se os IDs existirem), EEmovel (imagens de reserva). `'unsafe-inline'` em
    script e style: o Next injeta scripts inline e usar nonce deixaria todas as páginas dinâmicas,
    perdendo o cache. `frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'`,
    `form-action 'self'`.
- `src/lib/jsonld.ts` (novo): `jsonLd(dados)` = `JSON.stringify` com `<` trocado por `<`
  (JSON válido, o navegador lê igual). Usado em `(site)/page.tsx` e `(site)/imovel/[slug]/page.tsx`.
- `src/app/keystatic/layout.tsx`: sem `painelAtivo` → `notFound()` (remove o texto antigo).
  `/api/keystatic` já devolvia 404 quando desativado.
- `src/app/painel/acoes.ts` (`novoRascunho`): se o insert falhar com código `23505` (valor
  repetido), recalcula o código e tenta de novo, até 3 vezes.

### Riscos
- Uma origem esquecida na CSP só gera aviso (modo só-relatório). Ativar de verdade é um passo
  separado, depois de observar o site por um tempo.
- Painel logado e GA/Pixel não são testados nesta história: o painel precisa do login da consultora
  e os IDs de GA/Pixel não estão configurados. As origens deles estão na lista pela documentação
  oficial.

---

## Ready

| Passo do fluxo | Critério | Cenário Gherkin | Arquivo/ação/tela |
|---|---|---|---|
| 1. Sem X-Powered-By | CA1 | Cabeçalhos em produção | `next.config.ts` |
| 2. CSP só-relatório | CA2, CA3, CA8 | Cabeçalhos; Páginas sem violação | `next.config.ts` |
| 3. JSON-LD escapado | CA4 | JSON-LD escapado; Título com `</script>` | `src/lib/jsonld.ts`, home, imóvel |
| 4. Keystatic 404 | CA5 | Keystatic em produção | `src/app/keystatic/layout.tsx` |
| 5. "+" sem código repetido | CA7 | Código repetido no "+" | `src/app/painel/acoes.ts` |
| Alt. A dev | CA6 | Keystatic em desenvolvimento | `src/lib/painel.ts` (sem mudança) |
| Alt. B 3 tentativas | CA7 | Código repetido no "+" | `acoes.ts` |

- [x] Nenhuma célula vazia
- [x] Sem dependência de conteúdo da cliente
- [x] Pronta para desenvolvimento

---

## Code Review

- Alterados: `next.config.ts` (`poweredByHeader: false`, CSP só-relatório em produção),
  `src/app/(site)/page.tsx` e `src/app/(site)/imovel/[slug]/page.tsx` (JSON-LD via `jsonLd()`),
  `src/app/keystatic/layout.tsx` (`notFound()` sem painel ativo; texto antigo removido),
  `src/app/painel/acoes.ts` (`novoRascunho` com até 3 tentativas em `23505`),
  `docs/ARQUITETURA.md` (S7). Novo: `src/lib/jsonld.ts`. Para testar o build de produção
  localmente: `npm run build` e `npm run start -- --port 3001` (configuração local `site-producao`
  em `.claude/launch.json`, que não vai para o Git).
- Achado no QA do painel: `apagarArquivos()` em `src/app/painel/acoes.ts` apaga do Storage com a
  chave secreta, só depois de `exigirUsuario()`. Usado por `excluirImovel` e pela ação nova
  `apagarFoto` (o "✕" da miniatura, que antes apagava direto do navegador). Se falhar, registra no
  log e segue: um arquivo que sobrar só ocupa espaço. Nenhuma mudança no banco/regras.
- A CSP não bloqueia nada (só-relatório). Para ativar: trocar o nome do cabeçalho para
  `Content-Security-Policy` depois de um tempo sem avisos.
- `npm run check` verde.

## QA — 2026-12-07 (build de produção local, `npm run start` na porta 3001)

Evidências em `docs/stories/DM-007/evidencias/manual/`.

| Cenário | Resultado | Evidência |
|---|---|---|
| Sem `X-Powered-By`, com CSP só-relatório e os cabeçalhos antigos | ✅ | `01-cabecalhos-e-keystatic.txt` |
| `/keystatic`, `/keystatic/singleton/home`, `/api/keystatic/*` em produção | ✅ 404 nas 4 | `01-cabecalhos-e-keystatic.txt` |
| Keystatic em desenvolvimento (`npm run dev`) | ✅ editor abre com Páginas e Avaliações | leitura da página no navegador |
| A detecção de violação funciona | ✅ imagem de `example.com` injetada de propósito gerou o aviso "report-only" no console, sem bloquear | console |
| Páginas sem violação: home, comprar, alugar, sobre, anuncie, termos, privacidade, login do painel, imóvel (galeria aberta e navegada, mapa do Google carregado), contato (mapa sob demanda aberto) | ✅ nenhum aviso além do teste proposital | `03-imovel-mapa-sem-violacao.jpg`, `04-contato-mapa-sem-violacao.jpg` |
| JSON-LD da home (`RealEstateAgent`) e do imóvel (`RealEstateListing`, `BreadcrumbList`) | ✅ JSON válido, nenhum `<` literal | `02-jsonld.txt` |
| Texto `</script><script>alert(1)</script>` passando por `jsonLd()` | ✅ não contém `</script>`; `JSON.parse` devolve o original | `02-jsonld.txt` |
| Supabase devolve `23505` para código repetido (o valor que o "+" testa) | ✅ inserir outro `DM001` foi recusado com `23505`; 13 imóveis antes e depois | `05-codigo-repetido.txt` |
| Nada muda visualmente | ✅ páginas iguais às de antes nos prints | prints acima |

### Painel logado — 2026-12-07 (mesmo build local, login feito pelo usuário)

| Cenário | Resultado |
|---|---|
| Início do painel, editor, contatos: console sem violação da CSP | ✅ |
| Clique duplo no "+" (dois cliques no mesmo instante) | ✅ dois rascunhos, DM014 e DM015, sem tela de erro |
| Envio de fotos geradas no navegador (compressão + upload direto ao Storage) | ✅ sem violação (`blob:`, `*.supabase.co`) |
| Campos do editor salvos (título, bairro, quartos, preço) | ✅ conferido no banco |
| Trocar capa e escrever legenda | ✅ conferido no banco após recarregar |
| Destacar / tirar destaque pelo card | ✅ |
| Excluir imóvel com 2 fotos (antes da correção) | ❌ linhas apagadas, 2 arquivos ficaram no Storage → corrigido (item 5) |
| Depois da correção: "✕" em 1 de 3 fotos | ✅ 2 fotos no banco e 2 arquivos no Storage |
| Depois da correção: excluir o imóvel | ✅ 0 fotos, 0 arquivos; bucket inteiro sem órfãos; 13 imóveis como antes |

"Publicar" pelo card não foi clicado: o build local usa o banco de produção e o imóvel de teste
apareceria no site. O caminho é o mesmo de "Destacar" (ação do servidor + `atualizarSite`).

Pendência fora do escopo (já existia antes): o log do servidor mostra o aviso do Next "encountered
the unstable value `Date.now()` while prerendering" nas rotas do painel. As páginas funcionam.

Não testado: GA/Meta Pixel (IDs não configurados; origens pela documentação oficial).


## Deploy — 2026-12-07

- CI verde no último commit da branch (run 47872897782); merge fast-forward em `deborah-moreira`.
- Netlify publicou o build novo em ~45 s.
- Conferido no ar: `Content-Security-Policy-Report-Only` presente e sem `X-Powered-By`; `/keystatic`
  e `/api/keystatic/*` → 404; JSON-LD da home e de um imóvel sem `<` interno; página de imóvel
  (galeria + mapa do Google) e login do painel sem aviso da CSP no console.
- Próximo passo da CSP: depois de alguns dias sem avisos, trocar para `Content-Security-Policy`.
