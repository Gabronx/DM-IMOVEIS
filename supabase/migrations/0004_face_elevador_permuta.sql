-- =============================================================================
-- DM-017 — Face solar, elevador e "estuda permuta"
-- Como aplicar: Supabase → SQL Editor → New query → colar tudo → Run.
-- Aplicar ANTES do deploy (o site novo lê estas colunas). Pode rodar mais de uma vez.
-- =============================================================================

alter table public.imoveis add column if not exists face_solar text;
alter table public.imoveis drop constraint if exists imoveis_face_solar_check;
alter table public.imoveis add constraint imoveis_face_solar_check
  check (face_solar is null or face_solar in ('norte', 'sul', 'leste', 'oeste'));

-- Sem elevador (ou não informado) aparece "—" no site.
alter table public.imoveis add column if not exists elevador boolean not null default false;

-- Selo "Estuda permuta" no card e na página do imóvel.
alter table public.imoveis add column if not exists aceita_permuta boolean not null default false;
