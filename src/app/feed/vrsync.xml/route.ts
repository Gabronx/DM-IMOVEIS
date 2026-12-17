/**
 * Feed VRSync (Grupo OLX / ZAP / Viva Real) — e, em princípio, Chaves na Mão.
 *
 * URL pública: /feed/vrsync.xml — é esta que se informa ao portal na homologação.
 * O robô do portal lê o arquivo de tempos em tempos; imóvel que não aparecer aqui
 * sai do ar no portal. A fonte é sempre o painel (banco), via getImoveis().
 */
import { getImoveis } from "@/lib/imoveis";
import { gerarVrsync } from "@/lib/feeds/vrsync";
import { urlFotoJpgFeed } from "@/lib/feeds/fotos";
import { empresa } from "@/content/site";

/** Data de publicação do feed: a última atualização de imóvel (determinística = cacheável). */
function publishDate(imoveis: { atualizadoEm: string }[]) {
  const ms = imoveis.map((i) => Date.parse(i.atualizadoEm)).filter((n) => !Number.isNaN(n));
  const data = ms.length ? new Date(Math.max(...ms)) : new Date(0);
  return data.toISOString().slice(0, 19);
}

export async function GET() {
  const imoveis = await getImoveis("venda");

  const { xml, incluidos, ignorados } = gerarVrsync(imoveis, {
    provider: {
      nome: empresa.nome,
      email: empresa.email,
      contato: empresa.consultora,
      telefone: empresa.telefoneExibicao,
    },
    urlJpg: (url) => urlFotoJpgFeed(empresa.siteUrl, url),
    urlImovel: (slug) => `${empresa.siteUrl}/imovel/${slug}`,
    publishDate: publishDate(imoveis),
  });

  if (ignorados.length) {
    console.warn(`[feed vrsync] ${incluidos} incluídos, ${ignorados.length} fora:`, ignorados);
  }

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      // A CDN do portal/Netlify guarda por 1h; segue servindo a cópia antiga enquanto revalida.
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
