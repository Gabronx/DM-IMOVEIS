/**
 * Backup do Supabase: tabelas (imoveis, fotos, leads) e todas as fotos do bucket "imoveis".
 * Só lê. Nada no Supabase é alterado.
 *
 *   backups/fotos/<imovel_id>/<arquivo>    fotos (compartilhadas entre backups; só baixa as novas)
 *   backups/<AAAA-MM-DD_HHMM>/imoveis.json
 *   backups/<AAAA-MM-DD_HHMM>/fotos.json
 *   backups/<AAAA-MM-DD_HHMM>/leads.json
 *   backups/<AAAA-MM-DD_HHMM>/manifesto.json   contagens + tamanho e SHA-256 de cada foto
 *
 * A pasta backups/ tem dados pessoais (contatos). Fica fora do git; guarde em local privado.
 *
 * Uso: npm run backup     (= node --env-file=.env.local scripts/backup.mjs)
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local antes de rodar o backup.");
  process.exit(1);
}

const BUCKET = "imoveis";
const TABELAS = ["imoveis", "fotos", "leads"];
const raiz = join(process.cwd(), "backups");
const pastaFotos = join(raiz, "fotos");
const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const agora = new Date();
const dois = (n) => String(n).padStart(2, "0");
const carimbo = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}_${dois(agora.getHours())}${dois(agora.getMinutes())}`;
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Lê a tabela inteira, em páginas de 1000 linhas. */
async function lerTabela(nome) {
  const linhas = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await db.from(nome).select("*").order("id").range(de, de + 999);
    if (error) throw new Error(`tabela ${nome}: ${error.message}`);
    linhas.push(...data);
    if (data.length < 1000) return linhas;
  }
}

/** Lista todos os arquivos do bucket (pastas <imovel_id>/), com o tamanho informado pelo Storage. */
async function listarBucket(prefixo = "") {
  const arquivos = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await db.storage.from(BUCKET).list(prefixo, { limit: 1000, offset: de, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`bucket ${prefixo || "/"}: ${error.message}`);
    for (const item of data) {
      const caminho = prefixo ? `${prefixo}/${item.name}` : item.name;
      if (item.id === null) arquivos.push(...(await listarBucket(caminho))); // pasta
      else if (item.name !== ".emptyFolderPlaceholder") arquivos.push({ caminho, tamanho: item.metadata?.size ?? null });
    }
    if (data.length < 1000) return arquivos;
  }
}

async function baixar(caminho) {
  for (let tentativa = 1; ; tentativa++) {
    const { data, error } = await db.storage.from(BUCKET).download(caminho);
    if (!error) return Buffer.from(await data.arrayBuffer());
    if (tentativa === 3) throw new Error(error.message);
    await new Promise((r) => setTimeout(r, 1000 * tentativa));
  }
}

console.log(`Backup ${carimbo}`);
const tabelas = {};
for (const nome of TABELAS) {
  tabelas[nome] = await lerTabela(nome);
  console.log(`  ${nome}: ${tabelas[nome].length} linhas`);
}

const noBucket = await listarBucket();
console.log(`  bucket ${BUCKET}: ${noBucket.length} arquivos`);

/** SHA-256 de cada foto no backup anterior, para reaproveitar só arquivos íntegros. */
function hashesAnteriores() {
  if (!existsSync(raiz)) return new Map();
  const anterior = readdirSync(raiz).filter((n) => /^\d{4}-\d{2}-\d{2}_\d{4}$/.test(n)).sort().at(-1);
  const arq = anterior && join(raiz, anterior, "manifesto.json");
  if (!arq || !existsSync(arq)) return new Map();
  return new Map(JSON.parse(readFileSync(arq, "utf8")).fotos.map((f) => [f.caminho, f.sha256]));
}
const anteriores = hashesAnteriores();

const fotos = [];
const falhas = [];
let baixadas = 0;
let feitas = 0;

async function copiarFoto({ caminho, tamanho }) {
  const destino = join(pastaFotos, caminho);
  try {
    let conteudo = null;
    // A foto nunca muda (nome UUID): reaproveita a cópia local se estiver íntegra.
    if (existsSync(destino) && tamanho !== null && statSync(destino).size === tamanho) {
      const local = readFileSync(destino);
      if (anteriores.get(caminho) === sha256(local)) conteudo = local;
    }
    if (!conteudo) {
      conteudo = await baixar(caminho);
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, conteudo);
      baixadas++;
    }
    fotos.push({ caminho, tamanho: conteudo.length, sha256: sha256(conteudo) });
  } catch (e) {
    falhas.push({ caminho, erro: String(e.message ?? e) });
  }
  if (++feitas % 50 === 0) console.log(`  … ${feitas}/${noBucket.length}`);
}

// 6 downloads ao mesmo tempo
const fila = [...noBucket];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (fila.length) await copiarFoto(fila.shift());
  }),
);
fotos.sort((a, b) => a.caminho.localeCompare(b.caminho));

const pasta = join(raiz, carimbo);
mkdirSync(pasta, { recursive: true });
for (const nome of TABELAS) writeFileSync(join(pasta, `${nome}.json`), JSON.stringify(tabelas[nome], null, 2));
const manifesto = {
  criadoEm: agora.toISOString(),
  supabase: new URL(url).host,
  completo: falhas.length === 0,
  contagens: { ...Object.fromEntries(TABELAS.map((n) => [n, tabelas[n].length])), arquivosNoBucket: noBucket.length },
  fotos,
  falhas,
};
writeFileSync(join(pasta, "manifesto.json"), JSON.stringify(manifesto, null, 2));

// Fotos citadas no banco que não existem no bucket (não é falha do backup, mas vale avisar).
const noBucketSet = new Set(noBucket.map((a) => a.caminho));
const semArquivo = tabelas.fotos.filter((f) => !noBucketSet.has(f.caminho));

console.log(`\nFotos baixadas agora: ${baixadas} · já existiam: ${fotos.length - baixadas}`);
if (semArquivo.length) console.warn(`Aviso: ${semArquivo.length} linha(s) de "fotos" sem arquivo no bucket.`);
if (falhas.length) {
  console.error(`\nBACKUP INCOMPLETO: ${falhas.length} foto(s) não baixaram:`);
  for (const f of falhas) console.error(`  ${f.caminho}: ${f.erro}`);
  process.exit(1);
}
console.log(`Backup salvo em backups/${carimbo}/. Confira com: npm run backup:conferir`);
