/**
 * Camada de dados dos imóveis.
 *
 * Fonte: banco do Supabase (tabelas `imoveis` e `fotos`), alimentado pelo painel (/painel).
 * O site mostra imóveis "publicado" e "reservado" (este com o selo Reservado). A leitura fica em cache e é
 * renovada na hora em que a consultora salva algo no painel (tag "imoveis").
 *
 * Sem o Supabase configurado (ex.: desenvolvimento sem .env.local), usa a cópia
 * da carteira antiga em `src/data/imoveis.json`, só para o site não ficar vazio.
 * As páginas não precisam saber de onde cada imóvel veio.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import dados from "@/data/imoveis.json";
import { supabasePublico } from "./supabase/publico";
import { supabaseConfigurado, urlFoto } from "./supabase/config";
import { categoriaDoTipo, slugificar } from "./slug";

/** A DM só trabalha com venda (não aluga imóveis). */
export type Finalidade = "venda";

export type FaceSolar = "norte" | "sul" | "leste" | "oeste";
export const rotuloFace: Record<FaceSolar, string> = { norte: "Norte", sul: "Sul", leste: "Leste", oeste: "Oeste" };

export type Imovel = {
  codigo: string;
  slug: string;
  titulo: string;
  finalidade: Finalidade;
  /** Em fechamento de negócio: continua no site com o selo "Reservado". */
  reservado: boolean;
  categoria: string;
  tipo: string;
  descricao: string[];
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  andar: string | null;
  faceSolar: FaceSolar | null;
  /** Selo "Estuda permuta" (marcado no painel). */
  aceitaPermuta: boolean;
  /** Faixa "Exclusivo" no pé da foto do card. */
  exclusivo: boolean;
  comodidades: string[];
  fotos: string[];
  /** Legenda de cada foto (mesma ordem de `fotos`), usada no texto alternativo. */
  legendas: (string | null)[];
  areaTotal: number | null;
  areaUtil: number | null;
  preco: number | null;
  condominio: number | null;
  iptu: number | null;
  /** Rua e número ("Rua X, 100"); a dona pediu o endereço completo no site (2026-12-09). */
  endereco: string | null;
  cep: string | null;
  /** Coordenadas do endereço; sem elas o mapa mostra a rua ou o bairro. */
  lat: number | null;
  lng: number | null;
  bairro: string;
  cidade: string;
  uf: string;
  atualizadoEm: string;
  destaque: boolean;
  ordemDestaque: number | null;
};

/** Parágrafos separados por linha em branco; cada linha de lista vira um item. */
function paragrafos(texto: string) {
  return texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

const num = (v: unknown) => (v == null || v === "" ? null : Number(v));

type LinhaBanco = {
  codigo: string;
  slug: string;
  status: "publicado" | "reservado";
  finalidade: Finalidade;
  tipo: string;
  titulo: string;
  descricao: string;
  preco: number | string | null;
  condominio: number | string | null;
  iptu: number | string | null;
  bairro: string;
  cidade: string;
  uf: string;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  area_util: number | string | null;
  area_total: number | string | null;
  andar: string | null;
  face_solar: FaceSolar | null;
  aceita_permuta: boolean;
  exclusivo: boolean;
  comodidades: string[];
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  latitude: number | null;
  longitude: number | null;
  destaque: boolean;
  ordem_destaque: number | null;
  atualizado_em: string;
  fotos: { caminho: string; legenda: string | null; ordem: number }[];
};

async function doBanco(): Promise<Imovel[]> {
  "use cache";
  cacheTag("imoveis");
  cacheLife("hours");

  const { data, error } = await supabasePublico()
    .from("imoveis")
    .select(
      "codigo, slug, status, finalidade, tipo, titulo, descricao, preco, condominio, iptu, bairro, cidade, uf, quartos, suites, banheiros, vagas, area_util, area_total, andar, face_solar, aceita_permuta, exclusivo, comodidades, cep, logradouro, numero, latitude, longitude, destaque, ordem_destaque, atualizado_em, fotos(caminho, legenda, ordem)",
    )
    .in("status", ["publicado", "reservado"])
    .order("criado_em", { ascending: false });
  if (error) throw new Error(`Supabase: ${error.message}`);

  return (data as LinhaBanco[])
    .map((e) => {
      const fotos = [...e.fotos].sort((a, b) => a.ordem - b.ordem);
      return {
        codigo: e.codigo,
        slug: e.slug,
        titulo: e.titulo,
        finalidade: e.finalidade,
        reservado: e.status === "reservado",
        categoria: categoriaDoTipo(e.tipo),
        tipo: e.tipo,
        descricao: paragrafos(e.descricao),
        quartos: e.quartos,
        suites: e.suites,
        banheiros: e.banheiros,
        vagas: e.vagas,
        andar: e.andar || null,
        faceSolar: e.face_solar,
        aceitaPermuta: e.aceita_permuta,
        exclusivo: e.exclusivo,
        comodidades: e.comodidades ?? [],
        fotos: fotos.map((f) => urlFoto(f.caminho)),
        legendas: fotos.map((f) => f.legenda || null),
        areaTotal: num(e.area_total),
        areaUtil: num(e.area_util),
        preco: num(e.preco),
        condominio: num(e.condominio),
        iptu: num(e.iptu),
        endereco: e.logradouro ? [e.logradouro, e.numero].filter(Boolean).join(", ") : null,
        cep: e.cep,
        lat: e.latitude,
        lng: e.longitude,
        bairro: e.bairro,
        cidade: e.cidade,
        uf: e.uf,
        atualizadoEm: e.atualizado_em,
        destaque: e.destaque,
        ordemDestaque: e.ordem_destaque,
      };
    })
    .filter((i) => i.fotos.length > 0);
}

/** Reserva para desenvolvimento sem Supabase: carteira antiga (JSON). */
function daCopiaLocal(): Imovel[] {
  return (dados as unknown as Omit<Imovel, "legendas" | "destaque" | "ordemDestaque" | "reservado" | "endereco" | "cep" | "faceSolar" | "aceitaPermuta" | "exclusivo">[]).map((i, n) => ({
    ...i,
    reservado: false,
    faceSolar: null,
    aceitaPermuta: false,
    exclusivo: false,
    endereco: null,
    cep: null,
    legendas: i.fotos.map(() => null),
    destaque: n < 6,
    ordemDestaque: n,
  }));
}

async function carregar(): Promise<Imovel[]> {
  if (!supabaseConfigurado) return daCopiaLocal();
  try {
    return await doBanco();
  } catch (e) {
    // Banco fora do ar: o site continua no ar (sem imóveis) em vez de mostrar erro.
    console.error("[imoveis] falha ao ler o banco:", e);
    return [];
  }
}

export async function getImoveis(finalidade?: Finalidade) {
  const todos = await carregar();
  return finalidade ? todos.filter((i) => i.finalidade === finalidade) : todos;
}

export async function getImovelPorCodigo(codigo: string) {
  const alvo = codigo.trim().toLowerCase();
  return (await carregar()).find((i) => i.codigo.toLowerCase() === alvo) ?? null;
}

/**
 * Busca pelo slug da URL. Se o slug mudou (ex.: o título foi editado) mas o
 * código no final ainda existe, devolve o imóvel para a página redirecionar.
 */
export async function getImovelPorSlug(slug: string) {
  const todos = await carregar();
  const exato = todos.find((i) => i.slug === slug);
  if (exato) return { imovel: exato, redirecionar: false };
  // O código vai sempre no final do endereço (ex.: ...-curitiba-dm-001)
  const porCodigo = todos.find((i) => slug.toLowerCase().endsWith(`-${slugificar(i.codigo)}`));
  return porCodigo ? { imovel: porCodigo, redirecionar: true } : null;
}

/**
 * Distância em km entre dois imóveis (linha reta). Sem coordenadas em um deles, usa uma
 * estimativa: mesmo bairro fica perto, mesma cidade no meio e outra cidade por último.
 */
function distanciaKm(a: Imovel, b: Imovel) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) {
    if (a.cidade !== b.cidade) return 1000;
    return a.bairro === b.bairro ? 1 : 15;
  }
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Semelhantes: os imóveis mais próximos do que está aberto (pedido da dona, 2026-12-10).
 * Com a mesma distância (ex.: mesmo prédio), vem antes o mais parecido em tipo, preço e quartos.
 */
export async function getSemelhantes(base: Imovel, quantidade = 3) {
  const todos = await carregar();
  const pontuar = (i: Imovel) => {
    let p = 0;
    if (i.tipo === base.tipo) p += 3;
    if (i.preco && base.preco) p += Math.max(0, 3 - (Math.abs(i.preco - base.preco) / base.preco) * 6);
    if (i.quartos != null && i.quartos === base.quartos) p += 1;
    return p;
  };
  return todos
    .filter((i) => i.codigo !== base.codigo && i.finalidade === base.finalidade)
    .map((i) => ({ i, km: distanciaKm(base, i), p: pontuar(i) }))
    .sort((a, b) => a.km - b.km || b.p - a.p)
    .slice(0, quantidade)
    .map(({ i }) => i);
}

/** Destaques da home: imóveis marcados como destaque no painel, na ordem escolhida. Sempre no máximo 6 (2 linhas de 3). */
export async function getDestaques() {
  const todos = await carregar();
  const marcados = todos
    .filter((i) => i.destaque)
    .sort((a, b) => (a.ordemDestaque ?? 999) - (b.ordemDestaque ?? 999));
  // Sem nenhum marcado, mostra os mais recentes para a home não ficar vazia.
  return (marcados.length ? marcados : todos).slice(0, 6);
}

export async function getBairros() {
  const todos = await carregar();
  const mapa = new Map<string, { bairro: string; cidade: string; total: number }>();
  for (const i of todos) {
    const chave = `${i.bairro}|${i.cidade}`;
    const atual = mapa.get(chave) ?? { bairro: i.bairro, cidade: i.cidade, total: 0 };
    atual.total += 1;
    mapa.set(chave, atual);
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total || a.bairro.localeCompare(b.bairro));
}

export type BairroPagina = { slug: string; bairro: string; cidade: string; total: number };

/** Bairros que viram página própria (/comprar/[bairro]), deduplicados por slug (fica o de mais imóveis). */
export async function getBairrosPaginas(): Promise<BairroPagina[]> {
  const bairros = await getBairros();
  const porSlug = new Map<string, BairroPagina>();
  for (const b of bairros) {
    const slug = slugificar(b.bairro);
    const atual = porSlug.get(slug);
    if (!atual || b.total > atual.total) porSlug.set(slug, { slug, bairro: b.bairro, cidade: b.cidade, total: b.total });
  }
  return [...porSlug.values()];
}

/** Imóveis à venda de um bairro, pelo slug da URL (null se o bairro não existe). */
export async function getImoveisDoBairro(slug: string) {
  const alvo = (await getBairrosPaginas()).find((b) => b.slug === slug);
  if (!alvo) return null;
  const imoveis = (await getImoveis("venda")).filter((i) => i.bairro === alvo.bairro && i.cidade === alvo.cidade);
  return { ...alvo, imoveis };
}

export type OpcoesBusca = {
  cidades: string[];
  bairros: { bairro: string; cidade: string }[];
  tipos: string[];
};

/** Opções dos filtros, montadas a partir da carteira (de todas as finalidades). */
export async function getOpcoesBusca(): Promise<OpcoesBusca> {
  const todos = await carregar();
  const cidades = new Set<string>();
  const tipos = new Set<string>();
  const bairros = new Map<string, { bairro: string; cidade: string }>();
  for (const i of todos) {
    cidades.add(i.cidade);
    tipos.add(i.tipo);
    bairros.set(`${i.bairro}|${i.cidade}`, { bairro: i.bairro, cidade: i.cidade });
  }
  const ordenar = (a: string, b: string) => a.localeCompare(b, "pt-BR");
  return {
    cidades: [...cidades].sort(ordenar),
    bairros: [...bairros.values()].sort((a, b) => ordenar(a.bairro, b.bairro)),
    tipos: [...tipos].sort(ordenar),
  };
}

/* ---------- Formatação ---------- */

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function formatarPreco(valor: number | null) {
  return valor == null ? "Consulte" : brl.format(valor);
}

export function formatarArea(valor: number | null) {
  return valor == null ? null : `${valor.toLocaleString("pt-BR")} m²`;
}

export function urlImovel(i: Pick<Imovel, "slug">) {
  return `/imovel/${i.slug}`;
}

export function localImovel(i: Pick<Imovel, "bairro" | "cidade">) {
  return `${i.bairro} · ${i.cidade}`;
}
