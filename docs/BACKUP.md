# Backup e proteção contra pausa — Supabase

O Supabase está no plano gratuito: **não guarda backup que possamos baixar** e **pausa o projeto
depois de 7 dias sem uso**. Este documento explica o que protege o site contra as duas coisas.

## 1. Proteção contra pausa (automática)

A função agendada `netlify/functions/manter-ativo.mts` roda **uma vez por dia** no Netlify e faz
uma consulta leve ao Supabase (lê 1 imóvel publicado com a chave pública). Não precisa fazer nada.

Para conferir se está rodando: Netlify → projeto → **Logs → Functions → manter-ativo**. Cada
execução registra `Supabase ativo` ou o erro. Ela usa as mesmas variáveis do site
(`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).

Se mesmo assim o projeto pausar: entre no painel do Supabase e clique em **Restore project**. Os
dados não se perdem na pausa.

## 2. Backup (manual)

**Quando:** toda semana e sempre depois de cadastrar ou editar vários imóveis.

```
npm run backup
npm run backup:conferir
```

- Precisa do `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SECRET_KEY`.
- Só lê o Supabase; nada é alterado.
- O primeiro backup baixa todas as fotos (~40 MB, cerca de 1 minuto). Os seguintes baixam só as
  fotos novas (alguns segundos).
- `backup:conferir` confere cada foto pelo tamanho e pela impressão digital (SHA-256). Termina com
  "Backup completo." ou lista o que está faltando. Se faltar algo, rode `npm run backup` de novo:
  ele baixa de novo só o que estiver faltando ou corrompido.

### O que fica salvo

```
backups/
  fotos/<imovel_id>/<arquivo>          todas as fotos do bucket (compartilhadas entre backups)
  2026-12-07_1100/
    imoveis.json  fotos.json  leads.json
    manifesto.json                     data, contagens, tamanho e SHA-256 de cada foto
```

### Onde guardar

A pasta `backups/` tem **dados pessoais** dos contatos (nome, e-mail, telefone). Por isso:
- ela **não vai para o git** (está no `.gitignore`);
- copie para um lugar **privado** (pasta pessoal no Google Drive/OneDrive, HD externo). Nunca em
  pasta compartilhada ou link público;
- apague backups antigos que não precisar mais (LGPD: guardar só o necessário).

## 3. Restauração (se algo for apagado ou o projeto se perder)

> **Ainda não testada de ponta a ponta.** Exige um segundo projeto Supabase. Fazer um ensaio antes
> de precisar de verdade.

1. Crie um projeto novo no Supabase (ou use o atual, se só alguns dados se perderam).
2. No **SQL Editor**, rode `supabase/migrations/0001_inicial.sql` e depois `0002_permissoes.sql`.
3. Importe as tabelas, nesta ordem: `imoveis.json` → `fotos.json` → `leads.json` (as fotos
   dependem dos imóveis). Pelo painel do Supabase (Table Editor → Insert → importar) ou por script
   com a chave secreta.
4. Envie as fotos de `backups/fotos/` para o bucket `imoveis`, **mantendo o mesmo caminho**
   (`<imovel_id>/<arquivo>`), porque a tabela `fotos` aponta para esses caminhos.
5. Crie de novo a conta da consultora em Authentication (as contas de login não entram no backup)
   e confira que o cadastro público continua desligado.
6. Se o projeto for novo, troque as variáveis no Netlify e no `.env.local` e faça
   "Deploy project without cache".
