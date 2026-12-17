/**
 * Feed OpenNavent (ImovelWeb / Wimoveis — Grupo QuintoAndar).
 *
 * URL pública: /feed/opennavent.xml — informada no painel da ImovelWeb na homologação.
 * Fonte: o painel (banco), via getImoveis(). Imóvel que não vier aqui sai do ar no portal.
 */
import { getImoveis } from "@/lib/imoveis";
import { gerarOpenNavent } from "@/lib/feeds/opennavent";
import { empresa } from "@/content/site";

export async function GET() {
  const imoveis = await getImoveis("venda");

  const dataModificacaoMs = imoveis.reduce((max, i) => {
    const t = Date.parse(i.atualizadoEm);
    return Number.isNaN(t) ? max : Math.max(max, t);
  }, 0);

  const { xml, incluidos, ignorados } = gerarOpenNavent(imoveis, {
    provider: {
      // Código da imobiliária na ImovelWeb (conta da Deborah): definir na homologação.
      codigoImobiliaria: process.env.IMOVELWEB_CODIGO_IMOBILIARIA ?? "",
      email: empresa.email,
      contato: empresa.consultora,
      telefone: empresa.telefoneExibicao,
    },
    dataModificacaoMs,
  });

  if (ignorados.length) {
    console.warn(`[feed opennavent] ${incluidos} incluídos, ${ignorados.length} fora:`, ignorados);
  }

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
