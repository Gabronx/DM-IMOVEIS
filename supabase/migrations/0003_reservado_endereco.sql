-- =============================================================================
-- DM-016 — Status "Reservado", fim da locação e endereço por CEP
-- Como aplicar: Supabase → SQL Editor → New query → colar tudo → Run.
-- Pode ser executado mais de uma vez sem duplicar nada.
-- =============================================================================

-- --------------------------------------------- Endereço (uso interno) ----
-- Rua, número e CEP ficam só no painel: o site mostra bairro e cidade.
alter table public.imoveis add column if not exists cep        text;
alter table public.imoveis add column if not exists logradouro text;
alter table public.imoveis add column if not exists numero     text;

-- Coordenadas aproximadas (~150 m) para o mapa do site. As exatas (latitude/longitude)
-- vêm do endereço e não são entregues ao público.
alter table public.imoveis add column if not exists lat_aprox double precision
  generated always as (round((latitude * 700)::numeric) / 700) stored;
alter table public.imoveis add column if not exists lng_aprox double precision
  generated always as (round((longitude * 700)::numeric) / 700) stored;

-- ------------------------------------------ Situação e finalidade ----
-- A DM não aluga: o que era "alugado" (nenhum em 2026-12-09) vira "vendido".
update public.imoveis set status = 'vendido' where status = 'alugado';
update public.imoveis set finalidade = 'venda' where finalidade <> 'venda';

alter table public.imoveis drop constraint if exists imoveis_status_check;
alter table public.imoveis add constraint imoveis_status_check
  check (status in ('rascunho', 'publicado', 'reservado', 'vendido'));

alter table public.imoveis drop constraint if exists imoveis_finalidade_check;
alter table public.imoveis add constraint imoveis_finalidade_check
  check (finalidade = 'venda');

-- ------------------------------------------------- O que o público lê ----
-- Só imóveis no site (publicado e reservado). Vendidos saem também da API.
drop policy if exists "publico le imoveis visiveis" on public.imoveis;
create policy "publico le imoveis visiveis" on public.imoveis
  for select to anon
  using (status in ('publicado', 'reservado'));

drop policy if exists "publico le fotos de imoveis visiveis" on public.fotos;
create policy "publico le fotos de imoveis visiveis" on public.fotos
  for select to anon
  using (exists (
    select 1 from public.imoveis i
    where i.id = fotos.imovel_id and i.status in ('publicado', 'reservado')
  ));
