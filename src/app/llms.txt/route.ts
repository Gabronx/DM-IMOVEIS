import { empresa } from "@/content/site";
import { getBairrosPaginas } from "@/lib/imoveis";

/**
 * /llms.txt — resumo do site em texto, no padrão llms.txt, para modelos de IA
 * (ChatGPT, Perplexity, Claude…) entenderem e citarem a consultoria com precisão.
 */
export async function GET() {
  const base = empresa.siteUrl;
  const bairros = await getBairrosPaginas();
  const linhasBairros = bairros
    .map((b) => `- [Imóveis à venda em ${b.bairro}, ${b.cidade}](${base}/comprar/${b.slug})`)
    .join("\n");

  const txt = `# ${empresa.nome}

> Consultoria imobiliária em ${empresa.endereco.cidade}/${empresa.endereco.uf}. Apartamentos, coberturas e sobrados à venda, selecionados com critério, com atendimento próximo do primeiro contato à escritura. Consultora responsável: ${empresa.consultora} (${empresa.creci}).

## Páginas principais
- [Imóveis à venda](${base}/comprar): carteira completa, com filtros por bairro, quartos, vagas, preço e área.
- [A consultoria](${base}/sobre): quem é a ${empresa.nome} e como funciona o atendimento.
- [Anuncie seu imóvel](${base}/anuncie): para quem quer vender um imóvel com a consultoria.
- [Contato](${base}/contato): WhatsApp ${empresa.telefoneExibicao}; ${empresa.endereco.logradouro}, ${empresa.endereco.bairro}, ${empresa.endereco.cidade}/${empresa.endereco.uf}.

## Imóveis por bairro
${linhasBairros}

## Recursos
- [Mapa do site (sitemap.xml)](${base}/sitemap.xml)
`;

  return new Response(txt, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
