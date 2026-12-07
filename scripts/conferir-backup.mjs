/**
 * Confere se um backup está completo: toda foto do manifesto existe em backups/fotos/ com o
 * tamanho e o SHA-256 certos, e toda linha de fotos.json tem arquivo.
 * Não acessa o Supabase.
 *
 * Uso: npm run backup:conferir                 (backup mais recente)
 *      npm run backup:conferir -- 2026-12-07_1430
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(process.cwd(), "backups");
const backups = existsSync(raiz)
  ? readdirSync(raiz).filter((n) => /^\d{4}-\d{2}-\d{2}_\d{4}$/.test(n)).sort()
  : [];
const nome = process.argv[2] ?? backups.at(-1);
if (!nome || !existsSync(join(raiz, nome, "manifesto.json"))) {
  console.error(nome ? `Backup "${nome}" não encontrado em backups/.` : "Nenhum backup em backups/. Rode npm run backup.");
  process.exit(1);
}

const pasta = join(raiz, nome);
const ler = (arq) => JSON.parse(readFileSync(join(pasta, arq), "utf8"));
const manifesto = ler("manifesto.json");
const problemas = [];

for (const tabela of ["imoveis", "fotos", "leads"]) {
  const linhas = existsSync(join(pasta, `${tabela}.json`)) ? ler(`${tabela}.json`) : null;
  if (!linhas) problemas.push(`${tabela}.json ausente`);
  else if (linhas.length !== manifesto.contagens[tabela])
    problemas.push(`${tabela}.json tem ${linhas.length} linhas; o manifesto diz ${manifesto.contagens[tabela]}`);
}

for (const foto of manifesto.fotos) {
  const arq = join(raiz, "fotos", foto.caminho);
  if (!existsSync(arq)) {
    problemas.push(`foto ausente: ${foto.caminho}`);
    continue;
  }
  const conteudo = readFileSync(arq);
  if (conteudo.length !== foto.tamanho || createHash("sha256").update(conteudo).digest("hex") !== foto.sha256)
    problemas.push(`foto diferente da original (corrompida ou alterada): ${foto.caminho}`);
}

const noManifesto = new Set(manifesto.fotos.map((f) => f.caminho));
const linhasFotos = existsSync(join(pasta, "fotos.json")) ? ler("fotos.json") : [];
const semArquivo = linhasFotos.filter((f) => !noManifesto.has(f.caminho));

for (const f of manifesto.falhas ?? []) problemas.push(`não baixou no backup: ${f.caminho} (${f.erro})`);

const c = manifesto.contagens;
console.log(`Backup ${nome} (${manifesto.criadoEm})`);
console.log(`  ${c.imoveis} imóveis · ${c.fotos} linhas de fotos · ${c.leads} contatos · ${manifesto.fotos.length} arquivos conferidos`);
if (semArquivo.length) console.warn(`  Aviso: ${semArquivo.length} linha(s) de fotos.json sem arquivo (já não estavam no bucket).`);

if (problemas.length) {
  console.error(`\nBACKUP COM PROBLEMAS (${problemas.length}):`);
  for (const p of problemas.slice(0, 50)) console.error(`  ${p}`);
  if (problemas.length > 50) console.error(`  … e mais ${problemas.length - 50}`);
  process.exit(1);
}
console.log("\nBackup completo.");
