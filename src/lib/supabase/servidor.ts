import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from "./config";

/** Cliente com a sessão da consultora (cookies). Usado no painel e nas ações dele. */
export async function supabaseServidor() {
  const loja = await cookies();
  // Só na hora do pedido: o cliente lê o relógio (validade da sessão) e o Next não aceita relógio
  // na pré-renderização da página com os cookies ("unstable value Date.now() while prerendering").
  await connection();
  return createServerClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {
          // Chamado durante a renderização (sem permissão para gravar cookies): o proxy renova a sessão.
        }
      },
    },
  });
}
