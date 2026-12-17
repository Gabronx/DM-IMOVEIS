/**
 * Gerador do feed VRSync (padrão Grupo OLX / ZAP / Viva Real).
 *
 * O site é a FONTE: este feed lista os imóveis publicados para os portais lerem.
 * O mesmo padrão (Viva Real) atende ZAP, Viva Real e, em princípio, o Chaves na Mão.
 * Doc: https://developers.grupozap.com/feeds/  ·  XSD: http://xml.vivareal.com/vrsync.xsd
 *
 * Mapeamento completo em docs/integracao-portais-xml.md.
 */
import "server-only";
import type { Imovel } from "@/lib/imoveis";

/** Tipo do nosso painel → PropertyType do VRSync ("Category / Type"). */
const TIPO_VRSYNC: Record<string, string> = {
  Apartamento: "Residential / Apartment",
  Casa: "Residential / Home",
  Sobrado: "Residential / Sobrado",
  Cobertura: "Residential / Penthouse",
  "Casa em condomínio": "Residential / Condo",
  Chácara: "Residential / Farm Ranch",
  Terreno: "Residential / Land Lot",
  Comercial: "Commercial / Business",
};

const usageType = (tipo: string) => (tipo === "Comercial" ? "Commercial" : "Residential");
const usaLotArea = (tipo: string) => tipo === "Terreno" || tipo === "Chácara";

/**
 * Comodidade do painel → Feature do VRSync (valores fixos em inglês).
 * Sem equivalente seguro na lista oficial, a comodidade é simplesmente omitida
 * (nunca inventar valor). Conferir/ampliar contra a lista completa em
 * https://developers.grupozap.com/feeds/vrsync/elements/details.html
 */
const COMODIDADE_VRSYNC: Record<string, string> = {
  Piscina: "Pool",
  "Piscina adulta": "Pool",
  "Piscina aquecida": "Pool",
  "Piscina coberta": "Pool",
  "Piscina infantil": "Pool",
  Academia: "Gym",
  Elevador: "Elevator",
  Varanda: "Balcony",
  "Varanda Gourmet": "Balcony",
  Sacada: "Balcony",
  Mobiliado: "Furnished",
  Pet: "Pets Allowed",
  "Portão Eletrônico": "Electronic Gate",
  "Portaria 24 horas": "Concierge 24h",
  "Segurança 24h": "Concierge 24h",
  Playground: "Playground",
  Churrasqueira: "Barbecue Balcony",
  "Espaço Gourmet": "Gourmet Area",
  "Cozinha Gourmet": "Gourmet Area",
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Envolve em CDATA (para acentos, &, < etc.), fechando com segurança se o texto tiver "]]>". */
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;

/**
 * Motivos que tornam um imóvel inelegível para o VRSync (o arquivo todo falha se um
 * item obrigatório vier quebrado, então estes ficam de fora e são reportados).
 */
export function motivosForaVrsync(i: Imovel): string[] {
  const m: string[] = [];
  if (i.preco == null) m.push("sem preço");
  if (!i.cep) m.push("sem CEP");
  if (i.fotos.length < 5) m.push(`menos de 5 fotos (${i.fotos.length})`);
  return m;
}

/** Título válido (10–100 chars); gera um padrão se o do imóvel estiver fora da faixa. */
function titulo(i: Imovel) {
  const t = (i.titulo || "").trim();
  const base = t.length >= 10 ? t : `${i.tipo} à venda em ${i.bairro}, ${i.cidade}`;
  return base.slice(0, 100);
}

/** Descrição válida (50–3000 chars, sem HTML). */
function descricao(i: Imovel) {
  const d = i.descricao.join("\n").trim();
  const base = d.length >= 50 ? d : `${i.tipo} à venda em ${i.bairro}, ${i.cidade}. Consulte a DM Consultoria para mais informações sobre este imóvel.`;
  return base.slice(0, 3000);
}

/** "Rua X, 100" → { via: "Rua X", numero: "100" }. */
function separarEndereco(endereco: string | null): { via: string; numero: string } {
  if (!endereco) return { via: "", numero: "" };
  const idx = endereco.lastIndexOf(",");
  if (idx >= 0) return { via: endereco.slice(0, idx).trim(), numero: endereco.slice(idx + 1).trim() };
  return { via: endereco.trim(), numero: "" };
}

export type OpcoesVrsync = {
  provider: { nome: string; email: string; contato: string; telefone: string };
  /** URL JPG da foto servida no feed (o Zap só aceita JPG). */
  urlJpg: (urlFoto: string) => string;
  /** URL pública absoluta da página do imóvel. */
  urlImovel: (slug: string) => string;
  /** Data de publicação do feed, ISO sem fuso (YYYY-MM-DDTHH:mm:ss). */
  publishDate: string;
};

export type ResultadoVrsync = {
  xml: string;
  incluidos: number;
  ignorados: { codigo: string; motivos: string[] }[];
};

export function gerarVrsync(imoveis: Imovel[], o: OpcoesVrsync): ResultadoVrsync {
  const ignorados: { codigo: string; motivos: string[] }[] = [];
  const listings: string[] = [];
  for (const i of imoveis) {
    const motivos = motivosForaVrsync(i);
    if (motivos.length) {
      ignorados.push({ codigo: i.codigo, motivos });
      continue;
    }
    listings.push(listing(i, o));
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ListingDataFeed xmlns="http://www.vivareal.com/schemas/1.0/VRSync" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.vivareal.com/schemas/1.0/VRSync http://xml.vivareal.com/vrsync.xsd">
  <Header>
    <Provider>${esc(o.provider.nome)}</Provider>
    <Email>${esc(o.provider.email)}</Email>
    <ContactName>${esc(o.provider.contato)}</ContactName>
    <PublishDate>${esc(o.publishDate)}</PublishDate>
    <Telephone>${esc(o.provider.telefone)}</Telephone>
  </Header>
  <Listings>
${listings.join("\n")}
  </Listings>
</ListingDataFeed>
`;

  return { xml, incluidos: listings.length, ignorados };
}

function listing(i: Imovel, o: OpcoesVrsync): string {
  const { via, numero } = separarEndereco(i.endereco);
  const features = [...new Set(i.comodidades.map((c) => COMODIDADE_VRSYNC[c]).filter(Boolean))];
  const living = i.areaUtil ?? i.areaTotal;

  const media = i.fotos.map((f, n) => {
    const url = esc(o.urlJpg(f));
    const legenda = i.legendas[n];
    const cap = legenda ? ` caption="${esc(legenda)}"` : "";
    const primary = n === 0 ? ` primary="true"` : "";
    return `        <Item medium="image"${primary}${cap}>${url}</Item>`;
  });

  const det: string[] = [];
  det.push(`      <PropertyType>${TIPO_VRSYNC[i.tipo] ?? "Residential / Apartment"}</PropertyType>`);
  det.push(`      <UsageType>${usageType(i.tipo)}</UsageType>`);
  det.push(`      <ListPrice currency="BRL">${Math.round(i.preco!)}</ListPrice>`);
  if (i.condominio != null) det.push(`      <PropertyAdministrationFee currency="BRL">${Math.round(i.condominio)}</PropertyAdministrationFee>`);
  if (i.iptu != null) det.push(`      <Iptu currency="BRL" period="Yearly">${Math.round(i.iptu)}</Iptu>`);
  if (living != null) det.push(`      <LivingArea unit="square metres">${Math.round(living)}</LivingArea>`);
  if (usaLotArea(i.tipo) && i.areaTotal != null) det.push(`      <LotArea unit="square metres">${Math.round(i.areaTotal)}</LotArea>`);
  if (i.quartos != null) det.push(`      <Bedrooms>${i.quartos}</Bedrooms>`);
  if (i.suites != null) det.push(`      <Suites>${i.suites}</Suites>`);
  if (i.banheiros != null) det.push(`      <Bathrooms>${i.banheiros}</Bathrooms>`);
  if (i.vagas != null) det.push(`      <Garage type="Parking Space">${i.vagas}</Garage>`);
  det.push(`      <Description>${cdata(descricao(i))}</Description>`);
  if (features.length) {
    det.push(`      <Features>`);
    for (const f of features) det.push(`        <Feature>${f}</Feature>`);
    det.push(`      </Features>`);
  }

  const disp = via ? (numero ? "All" : "Street") : "Neighborhood";
  const loc = [
    `      <Country abbreviation="BR">Brasil</Country>`,
    `      <State abbreviation="${esc(i.uf)}">${esc(i.uf)}</State>`,
    `      <City>${cdata(i.cidade)}</City>`,
    `      <Neighborhood>${cdata(i.bairro)}</Neighborhood>`,
    via ? `      <Address>${cdata(via)}</Address>` : "",
    numero ? `      <StreetNumber>${esc(numero)}</StreetNumber>` : "",
    `      <PostalCode>${esc(i.cep!)}</PostalCode>`,
    i.lat != null ? `      <Latitude>${i.lat}</Latitude>` : "",
    i.lng != null ? `      <Longitude>${i.lng}</Longitude>` : "",
  ].filter(Boolean);

  return `    <Listing>
      <ListingID>${esc(i.codigo)}</ListingID>
      <Title>${cdata(titulo(i))}</Title>
      <TransactionType>For Sale</TransactionType>
      <DetailViewUrl>${esc(o.urlImovel(i.slug))}</DetailViewUrl>
      <Media>
${media.join("\n")}
      </Media>
      <Details>
${det.join("\n")}
      </Details>
      <Location displayAddress="${disp}">
${loc.join("\n")}
      </Location>
      <ContactInfo>
        <Name>${cdata(o.provider.contato)}</Name>
        <Email>${esc(o.provider.email)}</Email>
        <OfficeName>${cdata(o.provider.nome)}</OfficeName>
        <Telephone>${esc(o.provider.telefone)}</Telephone>
      </ContactInfo>
    </Listing>`;
}
