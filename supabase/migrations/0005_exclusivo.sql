-- =============================================================================
-- DM-019 — Selo "Exclusivo"
-- Como aplicar: Supabase → SQL Editor → New query → colar tudo → Run.
-- Aplicar ANTES do deploy (o site novo lê esta coluna). Pode rodar mais de uma vez.
-- =============================================================================

-- Faixa "Exclusivo" no pé da foto do card e selo na página do imóvel.
alter table public.imoveis add column if not exists exclusivo boolean not null default false;
