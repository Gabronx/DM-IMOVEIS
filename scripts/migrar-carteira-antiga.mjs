/**
 * Migração única: copia os 12 imóveis da carteira antiga (EEmovel) para o Supabase.
 *
 * Usa src/data/imoveis.json + fotos salvas em _originais/eemovel/<codigo>/NN.jpg.
 * Os imóveis recebem códigos novos (DM001, DM002…) e entram como "Publicado".
 * Os destaques da home seguem a ordem que estava no painel antigo (content/home.json).
 * Pode ser rodado de novo: imóveis já migrados (mesmo título) são pulados.
 *
 * Uso: node --env-file=.env.local scripts/migrar-carteira-antiga.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const raiz = process.cwd();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY (.env.local).");
const db = createClient(url, chave, { auth: { persistSession: false } });

const carteira = JSON.parse(readFileSync(join(raiz, "src/data/imoveis.json"), "utf8"));
const home = JSON.parse(readFileSync(join(raiz, "content/home.json"), "utf8"));
const destaques = home.destaques ?? [];
const capa = { "274444": 1 }; // ajuste editorial antigo: a 1ª foto deste imóvel tinha texto escrito

const slugificar = (t) =>
  t.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const slugImovel = (i) => `${slugificar(`${i.tipo} ${i.quartos ? `${i.quartos} quartos` : ""} ${i.bairro} ${i.cidade}`)}-${slugificar(i.codigo)}`;
function normalizarTitulo(t) {
  const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, "");
  const maiusculas = letras.replace(/[^A-ZÀ-Þ]/g, "").length;
  if (!letras.length || maiusculas / letras.length < 0.6) return t.trim();
  const m = t.toLocaleLowerCase("pt-BR").trim();
  return m.charAt(0).toLocaleUpperCase("pt-BR") + m.slice(1);
}

const { data: existentes, error: erroLista } = await db.from("imoveis").select("codigo, titulo");
if (erroLista) throw new Error(`Banco indisponível (o SQL foi executado?): ${erroLista.message}`);
const titulosExistentes = new Set(existentes.map((e) => e.titulo));
let proximo = existentes.reduce((m, e) => Math.max(m, Number(e.codigo.replace(/\D/g, "")) || 0), 0) + 1;

// Ordem: destaques primeiro (na ordem da home), depois o resto
const ordenada = [...carteira].sort((a, b) => {
  const ia = destaques.indexOf(a.codigo), ib = destaques.indexOf(b.codigo);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
});

for (const antigo of ordenada) {
  const titulo = normalizarTitulo(antigo.titulo);
  if (titulosExistentes.has(titulo)) {
    console.log(`= já migrado: ${titulo}`);
    continue;
  }
  const codigo = `DM${String(proximo++).padStart(3, "0")}`;
  const posDestaque = destaques.indexOf(antigo.codigo);
  const registro = {
    codigo,
    slug: slugImovel({ ...antigo, codigo }),
    status: "publicado",
    finalidade: antigo.finalidade,
    tipo: antigo.tipo,
    titulo,
    descricao: antigo.descricao.join("\n"),
    preco: antigo.preco,
    condominio: antigo.condominio,
    iptu: antigo.iptu,
    bairro: antigo.bairro,
    cidade: antigo.cidade,
    uf: antigo.uf,
    quartos: antigo.quartos,
    suites: antigo.suites,
    banheiros: antigo.banheiros,
    vagas: antigo.vagas,
    area_util: antigo.areaUtil,
    area_total: antigo.areaTotal,
    andar: antigo.andar,
    comodidades: antigo.comodidades,
    latitude: antigo.lat,
    longitude: antigo.lng,
    destaque: posDestaque >= 0,
    ordem_destaque: posDestaque >= 0 ? posDestaque + 1 : null,
  };
  const { data: novo, error } = await db.from("imoveis").insert(registro).select("id").single();
  if (error) throw new Error(`${titulo}: ${error.message}`);

  const pasta = join(raiz, "_originais/eemovel", antigo.codigo);
  let arquivos = existsSync(pasta) ? readdirSync(pasta).filter((f) => f.endsWith(".jpg")).sort() : [];
  const c = capa[antigo.codigo];
  if (c) arquivos = [arquivos[c], ...arquivos.filter((_, n) => n !== c)];

  const fotos = [];
  for (const [ordem, arquivo] of arquivos.entries()) {
    const caminho = `${novo.id}/${String(ordem).padStart(2, "0")}-${arquivo}`;
    const { error: e } = await db.storage
      .from("imoveis")
      .upload(caminho, readFileSync(join(pasta, arquivo)), { contentType: "image/jpeg", cacheControl: "31536000", upsert: true });
    if (e) throw new Error(`${codigo} foto ${arquivo}: ${e.message}`);
    fotos.push({ imovel_id: novo.id, caminho, ordem });
  }
  if (fotos.length) {
    const { error: e } = await db.from("fotos").insert(fotos);
    if (e) throw new Error(`${codigo} fotos: ${e.message}`);
  }
  console.log(`+ ${codigo} (era ${antigo.codigo}) · ${fotos.length} fotos · ${titulo}`);
}
console.log("Migração concluída.");
