/**
 * Gerador do feed OpenNavent (ImovelWeb / Wimoveis — Grupo QuintoAndar).
 *
 * Dialeto diferente do VRSync. A ImovelWeb aceita fotos em webp (sem conversão) e
 * NÃO exige CEP nem mínimo de fotos, então inclui bem mais imóveis que o Zap.
 * Doc: https://open-classifieds.notion.site/bra  ·  XSD: OpenNaventAvisoBR.xsd (v1.1)
 *
 * PENDÊNCIA (ver docs/integracao-portais-xml.md): as `caracteristicas` (quartos,
 * banheiros, vagas, área, comodidades, condomínio, IPTU) usam IDs do catálogo da
 * API deles (/v1/tipopropriedades/{idTipo}/caracteristicas), que só obtemos com as
 * credenciais da homologação. Até lá o bloco fica de fora — ver `caracteristicas()`.
 */
import "server-only";
import type { Imovel } from "@/lib/imoveis";

/**
 * Tipo do painel → tipo/subTipo do OpenNavent.
 * PROVISÓRIO: os valores (e eventuais idTipo/idSubTipo) devem ser confirmados contra
 * o catálogo /v1/tipopropriedade da ImovelWeb na homologação. "Casa em condomínio"
 * segue o exemplo da doc (tipo "Casa", subTipo "Condominio").
 */
const TIPO_ON: Record<string, { tipo: string; subTipo?: string }> = {
  Apartamento: { tipo: "Apartamento" },
  Casa: { tipo: "Casa" },
  Sobrado: { tipo: "Casa", subTipo: "Sobrado" },
  Cobertura: { tipo: "Apartamento", subTipo: "Cobertura" },
  "Casa em condomínio": { tipo: "Casa", subTipo: "Condominio" },
  Chácara: { tipo: "Chácara" },
  Terreno: { tipo: "Terreno" },
  Comercial: { tipo: "Comercial" },
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;

/** Sem preço (Brasil não aceita 0) ou sem nenhuma foto, o anúncio fica de fora. */
export function motivosForaOpenNavent(i: Imovel): string[] {
  const m: string[] = [];
  if (i.preco == null || i.preco <= 0) m.push("sem preço");
  if (i.fotos.length < 1) m.push("sem fotos");
  return m;
}

function titulo(i: Imovel) {
  const t = (i.titulo || "").trim();
  const base = t.length >= 10 ? t : `${i.tipo} à venda em ${i.bairro}, ${i.cidade}`;
  return base.slice(0, 100);
}

function descricao(i: Imovel) {
  const d = i.descricao.join("\n").trim();
  return (d || `${i.tipo} à venda em ${i.bairro}, ${i.cidade}.`).slice(0, 10000);
}

/**
 * TODO (catálogo da ImovelWeb): mapear quartos/banheiros/suítes/vagas/área/comodidades/
 * condomínio/IPTU para <caracteristica> (id + valor|idValor) usando os IDs de
 * /v1/tipopropriedades/{idTipo}/caracteristicas. Sem as credenciais ainda, retorna vazio.
 */
function caracteristicas(): string[] {
  return [];
}

export type OpcoesOpenNavent = {
  provider: {
    /** Código da imobiliária na ImovelWeb (conta da Deborah). Vazio = usa o padrão da conta do feed. */
    codigoImobiliaria: string;
    email: string;
    contato: string;
    telefone: string;
  };
  /** Data de modificação do arquivo, em Unix ms (determinística = última atualização). */
  dataModificacaoMs: number;
};

export type ResultadoOpenNavent = {
  xml: string;
  incluidos: number;
  ignorados: { codigo: string; motivos: string[] }[];
};

export function gerarOpenNavent(imoveis: Imovel[], o: OpcoesOpenNavent): ResultadoOpenNavent {
  const ignorados: { codigo: string; motivos: string[] }[] = [];
  const nodes: string[] = [];
  for (const i of imoveis) {
    const motivos = motivosForaOpenNavent(i);
    if (motivos.length) {
      ignorados.push({ codigo: i.codigo, motivos });
      continue;
    }
    nodes.push(imovel(i, o));
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenNavent>
  <dataModificacao>${cdata(String(o.dataModificacaoMs))}</dataModificacao>
  <Imoveis>
${nodes.join("\n")}
  </Imoveis>
</OpenNavent>
`;

  return { xml, incluidos: nodes.length, ignorados };
}

function imovel(i: Imovel, o: OpcoesOpenNavent): string {
  const t = TIPO_ON[i.tipo] ?? { tipo: i.tipo };

  const imagens = i.fotos.map((f, n) => {
    const legenda = i.legendas[n];
    const tituloImg = legenda ? `\n          <titulo>${cdata(legenda)}</titulo>` : "";
    return `        <imagem>
          <urlImagem>${cdata(f)}</urlImagem>${tituloImg}
        </imagem>`;
  });

  const loc = [
    i.endereco ? `      <endereco>${cdata(i.endereco)}</endereco>` : "",
    `      <localidade>${cdata(`${i.bairro},${i.cidade},${i.uf},Brasil`)}</localidade>`,
    i.cep ? `      <codigoPostal>${esc(i.cep)}</codigoPostal>` : "",
    `      <mostrarMapa>${i.lat != null && i.lng != null ? "EXACTO" : "NO"}</mostrarMapa>`,
    i.lng != null ? `      <longitude>${i.lng}</longitude>` : "",
    i.lat != null ? `      <latitude>${i.lat}</latitude>` : "",
  ].filter(Boolean);

  const pub = [
    o.provider.codigoImobiliaria ? `      <codigoImobiliaria>${esc(o.provider.codigoImobiliaria)}</codigoImobiliaria>` : "",
    `      <emailContato>${esc(o.provider.email)}</emailContato>`,
    `      <nomeContato>${cdata(o.provider.contato)}</nomeContato>`,
    `      <telefoneContato>${esc(o.provider.telefone)}</telefoneContato>`,
  ].filter(Boolean);

  const tipoNode = [
    `        <tipo>${cdata(t.tipo)}</tipo>`,
    t.subTipo ? `        <subTipo>${cdata(t.subTipo)}</subTipo>` : "",
  ].filter(Boolean);

  const caract = caracteristicas();
  const caractNode = caract.length ? `
      <caracteristicas>
${caract.join("\n")}
      </caracteristicas>` : "";

  return `    <Imovel>
      <codigoAnuncio>${esc(i.codigo)}</codigoAnuncio>
      <codigoReferencia>${esc(i.codigo)}</codigoReferencia>
      <tipoPropriedade>
${tipoNode.join("\n")}
      </tipoPropriedade>
      <titulo>${cdata(titulo(i))}</titulo>
      <descricao>${cdata(descricao(i))}</descricao>
      <precos>
        <preco>
          <quantidade>${Math.round(i.preco!)}</quantidade>
          <moeda>BRL</moeda>
          <operacao>Venda</operacao>
        </preco>
      </precos>${caractNode}
      <multimidia>
        <imagens>
${imagens.join("\n")}
        </imagens>
      </multimidia>
      <localizacao>
${loc.join("\n")}
      </localizacao>
      <publicador>
${pub.join("\n")}
      </publicador>
      <publicacao>
        <tipoPublicacao>${cdata("SIMPLE")}</tipoPublicacao>
      </publicacao>
    </Imovel>`;
}
