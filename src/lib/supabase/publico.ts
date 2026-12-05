import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from "./config";

/**
 * Leitura pública (sem login), usada pelo site. Só enxerga o que as regras de
 * segurança liberam: imóveis publicados/vendidos/alugados e suas fotos.
 * Não usa cookies, então pode ficar dentro de funções "use cache".
 */
export function supabasePublico() {
  return createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
