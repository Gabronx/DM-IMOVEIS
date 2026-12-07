/**
 * Função agendada do Netlify: consulta o Supabase uma vez por dia para o projeto
 * (plano gratuito) não pausar depois de 7 dias sem uso.
 *
 * Usa só a chave pública: o RLS deixa ler apenas imóveis publicados.
 * Funções agendadas não têm endereço público; só o Netlify as executa.
 * O resultado aparece em Netlify → Logs → Functions → manter-ativo.
 */
export default async function manterAtivo(): Promise<Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) {
    console.error("[manter-ativo] faltam NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
    return new Response("variáveis ausentes", { status: 500 });
  }

  try {
    const resposta = await fetch(`${url}/rest/v1/imoveis?select=id&limit=1`, {
      headers: { apikey: chave, Authorization: `Bearer ${chave}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!resposta.ok) {
      console.error(`[manter-ativo] Supabase respondeu ${resposta.status}: ${await resposta.text()}`);
      return new Response("erro", { status: 500 });
    }
    console.log("[manter-ativo] Supabase ativo");
    return new Response("ok");
  } catch (e) {
    console.error("[manter-ativo] Supabase não respondeu", e);
    return new Response("erro", { status: 500 });
  }
}

export const config = { schedule: "@daily" };
