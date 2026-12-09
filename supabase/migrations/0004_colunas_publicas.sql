-- =============================================================================
-- DM-016 — O público não lê CEP, rua, número nem coordenadas exatas
-- APLICAR SÓ DEPOIS que o site novo (que lê lat_aprox/lng_aprox) estiver no ar:
-- o site antigo lê latitude/longitude e ficaria sem imóveis.
-- Como aplicar: Supabase → SQL Editor → New query → colar tudo → Run.
-- =============================================================================

-- Logado (a consultora) lê tudo pela regra "consultora gerencia ...".
-- Por coluna: o público não lê CEP, rua, número nem as coordenadas exatas.
revoke select on public.imoveis from anon;
grant select (
  id, codigo, slug, status, finalidade, tipo, titulo, descricao, preco, condominio, iptu,
  bairro, cidade, uf, quartos, suites, banheiros, vagas, area_util, area_total, andar,
  comodidades, lat_aprox, lng_aprox, destaque, ordem_destaque, criado_em, atualizado_em
) on public.imoveis to anon;
