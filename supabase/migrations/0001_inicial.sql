-- =============================================================================
-- DM Consultoria Patrimonial — estrutura inicial do banco (Supabase)
-- Como aplicar: Supabase → SQL Editor → New query → colar tudo → Run.
-- Pode ser executado mais de uma vez sem duplicar nada.
-- =============================================================================

-- ---------------------------------------------------------------- Imóveis ----
create table if not exists public.imoveis (
  id              uuid primary key default gen_random_uuid(),
  codigo          text not null unique,                       -- ex.: DM001 (aparece na página e no WhatsApp)
  slug            text not null unique,                       -- endereço da página: /imovel/<slug>
  status          text not null default 'rascunho'
                  check (status in ('rascunho', 'publicado', 'vendido', 'alugado')),
  finalidade      text not null default 'venda' check (finalidade in ('venda', 'aluguel')),
  tipo            text not null,                              -- Apartamento, Casa, Sobrado...
  titulo          text not null,
  descricao       text not null default '',
  preco           numeric(14, 2),
  condominio      numeric(12, 2),
  iptu            numeric(12, 2),
  bairro          text not null,
  cidade          text not null default 'Curitiba',
  uf              text not null default 'PR',
  quartos         smallint check (quartos >= 0),
  suites          smallint check (suites >= 0),
  banheiros       smallint check (banheiros >= 0),
  vagas           smallint check (vagas >= 0),
  area_util       numeric(10, 2) check (area_util >= 0),
  area_total      numeric(10, 2) check (area_total >= 0),
  andar           text,
  comodidades     text[] not null default '{}',
  latitude        double precision,
  longitude       double precision,
  destaque        boolean not null default false,              -- aparece em "Imóveis em destaque" na home
  ordem_destaque  integer,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index if not exists imoveis_status_idx on public.imoveis (status, finalidade);
create index if not exists imoveis_destaque_idx on public.imoveis (destaque, ordem_destaque);

-- ------------------------------------------------------------------ Fotos ----
create table if not exists public.fotos (
  id          uuid primary key default gen_random_uuid(),
  imovel_id   uuid not null references public.imoveis (id) on delete cascade,
  caminho     text not null,                                  -- caminho no Storage: imoveis/<id>/<arquivo>
  legenda     text,
  ordem       integer not null default 0,                     -- 0 = capa
  largura     integer,
  altura      integer,
  criado_em   timestamptz not null default now()
);

create index if not exists fotos_imovel_idx on public.fotos (imovel_id, ordem);

-- -------------------------------------------------- Contatos (leads) ----
create table if not exists public.leads (
  id             uuid primary key default gen_random_uuid(),
  origem         text not null check (origem in ('interesse-imovel', 'anuncie', 'contato')),
  nome           text not null,
  email          text not null,
  telefone       text not null,
  mensagem       text,
  imovel_codigo  text,
  extras         jsonb not null default '{}',
  lido           boolean not null default false,
  criado_em      timestamptz not null default now()
);

create index if not exists leads_criado_idx on public.leads (criado_em desc);

-- ------------------------------------------- atualizado_em automático ----
create or replace function public.tocar_atualizado_em()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists imoveis_atualizado_em on public.imoveis;
create trigger imoveis_atualizado_em
  before update on public.imoveis
  for each row execute function public.tocar_atualizado_em();

-- ============================================================ Segurança ====
-- RLS: o público só LÊ imóveis visíveis e suas fotos. Só usuários logados
-- (a consultora) alteram dados. Contatos são gravados pelo servidor do site
-- (chave secreta) e lidos só por usuários logados.
-- IMPORTANTE: em Authentication → Sign In / Providers, desligue
-- "Allow new users to sign up", para ninguém mais criar conta.

alter table public.imoveis enable row level security;
alter table public.fotos   enable row level security;
alter table public.leads   enable row level security;

-- Imóveis
drop policy if exists "publico le imoveis visiveis" on public.imoveis;
create policy "publico le imoveis visiveis" on public.imoveis
  for select to anon, authenticated
  using (status in ('publicado', 'vendido', 'alugado'));

drop policy if exists "consultora gerencia imoveis" on public.imoveis;
create policy "consultora gerencia imoveis" on public.imoveis
  for all to authenticated using (true) with check (true);

-- Fotos
drop policy if exists "publico le fotos de imoveis visiveis" on public.fotos;
create policy "publico le fotos de imoveis visiveis" on public.fotos
  for select to anon, authenticated
  using (exists (
    select 1 from public.imoveis i
    where i.id = fotos.imovel_id and i.status in ('publicado', 'vendido', 'alugado')
  ));

drop policy if exists "consultora gerencia fotos" on public.fotos;
create policy "consultora gerencia fotos" on public.fotos
  for all to authenticated using (true) with check (true);

-- Contatos: só a consultora lê/atualiza/apaga (o site grava com a chave secreta)
drop policy if exists "consultora gerencia leads" on public.leads;
create policy "consultora gerencia leads" on public.leads
  for all to authenticated using (true) with check (true);

-- ============================================================== Storage ====
-- Bucket público "imoveis": qualquer pessoa vê as fotos; só a consultora envia/apaga.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imoveis', 'imoveis', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "consultora envia fotos" on storage.objects;
create policy "consultora envia fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'imoveis');

drop policy if exists "consultora altera fotos" on storage.objects;
create policy "consultora altera fotos" on storage.objects
  for update to authenticated using (bucket_id = 'imoveis') with check (bucket_id = 'imoveis');

drop policy if exists "consultora apaga fotos" on storage.objects;
create policy "consultora apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'imoveis');
