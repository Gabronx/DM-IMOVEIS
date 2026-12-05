import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Acesso total (chave secreta). Só no servidor, só para tarefas que o público
 * não pode fazer diretamente, como gravar os contatos dos formulários.
 */
export function supabaseAdmin() {
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !chave) return null;
  return createClient(SUPABASE_URL, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}
