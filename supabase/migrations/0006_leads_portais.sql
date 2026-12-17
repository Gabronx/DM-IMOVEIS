-- =============================================================================
-- Leads vindos dos portais (webhook) — ex.: Grupo Zap/OLX
-- Como aplicar: Supabase → SQL Editor → New query → colar → Run.
-- Pode rodar mais de uma vez sem efeito colateral.
-- =============================================================================

-- 1) Nova origem 'portal' (além dos formulários do site)
alter table public.leads drop constraint if exists leads_origem_check;
alter table public.leads add constraint leads_origem_check
  check (origem in ('interesse-imovel', 'anuncie', 'contato', 'portal'));

-- 2) Idempotência: id do lead no portal (ex.: originLeadId do Grupo Zap).
--    O webhook pode receber o mesmo lead mais de uma vez (reenvios); o índice
--    único garante que ele entre só uma vez. Nulo para os leads dos formulários.
alter table public.leads add column if not exists externo_id text;
create unique index if not exists leads_externo_id_key
  on public.leads (externo_id) where externo_id is not null;
