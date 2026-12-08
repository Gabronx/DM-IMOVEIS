/**
 * Função agendada do Netlify: apaga os contatos (tabela `leads`) de quem não fala com a DM há mais
 * de 2 anos, como promete a política de privacidade (item 6).
 *
 * "Último contato" é por pessoa: se a mesma pessoa (mesmo e-mail ou mesmo telefone) mandou outro
 * contato nos últimos 2 anos, os contatos antigos dela ficam.
 * Dados de negócios fechados (contratos, documentos) não ficam no painel; esta limpeza não os afeta.
 *
 * Usa a chave secreta (o RLS só deixa a consultora logada ler e apagar contatos).
 * Funções agendadas não têm endereço público; só o Netlify as executa.
 * O resultado aparece em Netlify → Logs → Functions → limpar-contatos.
 */

const ANOS = 2;
const LOTE = 100;

type Contato = { id: string; email: string; telefone: string };

const chaveEmail = (e: string) => e.trim().toLowerCase();
const chaveTelefone = (t: string) => t.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");

/** Dos contatos antigos, os que podem ser apagados: a pessoa não tem nenhum contato recente. */
export function contatosParaApagar(antigos: Contato[], recentes: Omit<Contato, "id">[]) {
  const emails = new Set(recentes.map((r) => chaveEmail(r.email)));
  const telefones = new Set(recentes.map((r) => chaveTelefone(r.telefone)).filter(Boolean));
  return antigos
    .filter((a) => !emails.has(chaveEmail(a.email)) && !telefones.has(chaveTelefone(a.telefone)))
    .map((a) => a.id);
}

export function dataLimite(agora = new Date()) {
  const d = new Date(agora);
  d.setUTCFullYear(d.getUTCFullYear() - ANOS);
  return d;
}

export default async function limparContatos(): Promise<Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) {
    console.error("[limpar-contatos] faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SECRET_KEY");
    return new Response("variáveis ausentes", { status: 500 });
  }
  const headers = { apikey: chave, Authorization: `Bearer ${chave}` };
  const api = (consulta: string, init?: RequestInit) =>
    fetch(`${url}/rest/v1/leads?${consulta}`, {
      ...init,
      headers: { ...headers, ...init?.headers },
      signal: AbortSignal.timeout(20_000),
    }).then(async (r) => {
      if (!r.ok) throw new Error(`Supabase respondeu ${r.status}: ${await r.text()}`);
      return r;
    });

  try {
    const limite = encodeURIComponent(dataLimite().toISOString());
    const antigos: Contato[] = await (await api(`select=id,email,telefone&criado_em=lt.${limite}`)).json();
    if (!antigos.length) {
      console.log("[limpar-contatos] nenhum contato com mais de 2 anos");
      return new Response("ok");
    }
    const recentes: Omit<Contato, "id">[] = await (await api(`select=email,telefone&criado_em=gte.${limite}`)).json();
    const ids = contatosParaApagar(antigos, recentes);
    for (let i = 0; i < ids.length; i += LOTE) {
      await api(`id=in.(${ids.slice(i, i + LOTE).join(",")})`, {
        method: "DELETE",
        headers: { Prefer: "return=minimal" },
      });
    }
    console.log(
      `[limpar-contatos] ${ids.length} contato(s) apagado(s); ${antigos.length - ids.length} mantido(s) por contato recente da mesma pessoa`,
    );
    return new Response("ok");
  } catch (e) {
    console.error("[limpar-contatos] falhou", e);
    return new Response("erro", { status: 500 });
  }
}

// Toda segunda-feira às 6h UTC (3h em Curitiba).
export const config = { schedule: "0 6 * * 1" };
