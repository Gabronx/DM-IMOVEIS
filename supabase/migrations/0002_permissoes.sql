-- =============================================================================
-- Permissões de acesso às tabelas (projetos novos do Supabase não liberam
-- as tabelas para a API automaticamente). As regras de segurança (RLS) do
-- script 0001 continuam valendo por cima destas permissões.
-- Como aplicar: Supabase → SQL Editor → New query → colar tudo → Run.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Site (visitante): só leitura de imóveis e fotos (RLS limita aos publicados)
grant select on public.imoveis, public.fotos to anon, authenticated;

-- Consultora (logada): cadastra, edita e apaga imóveis e fotos; lê e organiza os contatos
grant insert, update, delete on public.imoveis, public.fotos to authenticated;
grant select, update, delete on public.leads to authenticated;

-- Servidor do site (chave secreta): grava os contatos dos formulários e faz manutenções
grant all on public.imoveis, public.fotos, public.leads to service_role;
