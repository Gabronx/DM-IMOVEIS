/** Fotos do iPhone que nem todo navegador abre: HEIC (padrão da câmera) e Apple ProRAW (.dng). */

/** Erro com explicação para a consultora (aparece ao lado do nome da foto). */
export class ErroFoto extends Error {}

/** Reconhece pelo tipo ou pelo nome: no Windows, .heic e .dng costumam chegar sem tipo. */
export const pareceFoto = (a: File) => a.type.startsWith("image/") || /\.(jpe?g|png|webp|avif|heic|heif|dng)$/i.test(a.name);

const texto = (b: Uint8Array) => String.fromCharCode(...b);
const bytes = async (b: Blob, inicio: number, tamanho: number) =>
  new Uint8Array(await b.slice(inicio, inicio + tamanho).arrayBuffer());

// ------------------------------------------------------------------ HEIC ---

export async function ehHeic(b: Blob) {
  const t = texto(await bytes(b, 4, 8));
  return t.startsWith("ftyp") && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(t.slice(4));
}

/**
 * Converte o HEIC em navegadores sem suporte (Chrome, Edge e Firefox no computador).
 * O conversor (~800 KB) só é baixado aqui, quando aparece a primeira foto HEIC. A versão "csp" não usa eval.
 */
export async function abrirHeic(b: Blob) {
  const { heicTo } = await import("heic-to/csp");
  return heicTo({ blob: b, type: "bitmap" });
}

/** O iPhone fotografa em Display P3. O conversor entrega os números sem o perfil, e as cores ficariam lavadas. */
export async function ehDisplayP3(b: Blob) {
  const t = new TextDecoder("latin1").decode(await bytes(b, 0, 262144));
  return t.includes("Display P3") || t.includes([..."Display P3"].join("\0"));
}

// ------------------------------------------------------- Apple ProRAW (DNG) ---

/** Menor lado maior aceito para a versão pronta guardada dentro do DNG. */
const PREVIA_MINIMA = 1600;

type Previa = { inicio: number; tamanho: number; largura: number; altura: number };

/**
 * O DNG é um TIFF com os dados crus do sensor (25 a 75 MB) e uma versão pronta em JPEG, já com o
 * tratamento do iPhone. Usamos essa versão, sem carregar os dados crus. Devolve null se não for DNG/TIFF.
 */
export async function jpegDoDng(b: Blob): Promise<Blob | null> {
  const cab = new DataView((await bytes(b, 0, 8)).buffer);
  if (cab.byteLength < 8) return null;
  const le = cab.getUint16(0) === 0x4949;
  if ((!le && cab.getUint16(0) !== 0x4d4d) || cab.getUint16(2, le) !== 42) return null;

  const previas: Previa[] = [];
  const vistos = new Set<number>();
  const fila = [cab.getUint32(4, le)];
  let orientacao = 1;

  while (fila.length && vistos.size < 32) {
    const pos = fila.shift()!;
    if (!pos || vistos.has(pos) || pos + 2 > b.size) continue;
    const primeiro = vistos.size === 0;
    vistos.add(pos);
    const n = new DataView((await bytes(b, pos, 2)).buffer).getUint16(0, le);
    const ifd = new DataView((await bytes(b, pos + 2, n * 12 + 4)).buffer);
    if (ifd.byteLength < n * 12) continue;

    const campos = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const o = i * 12;
      const tipo = ifd.getUint16(o + 2, le);
      const qtd = ifd.getUint32(o + 4, le);
      const tam = tipo === 3 ? 2 : tipo === 4 || tipo === 13 ? 4 : 0;
      if (!tam || qtd > 64) continue;
      const fora = qtd * tam > 4;
      const v = fora ? new DataView((await bytes(b, ifd.getUint32(o + 8, le), qtd * tam)).buffer) : ifd;
      if (fora && v.byteLength < qtd * tam) continue;
      const base = fora ? 0 : o + 8;
      campos.set(
        ifd.getUint16(o, le),
        Array.from({ length: qtd }, (_, k) => (tam === 2 ? v.getUint16(base + k * 2, le) : v.getUint32(base + k * 4, le))),
      );
    }
    const um = (tag: number) => campos.get(tag)?.[0] ?? 0;
    if (primeiro) orientacao = um(274) || 1;
    fila.push(...(campos.get(330) ?? []));
    if (ifd.byteLength >= n * 12 + 4) fila.push(ifd.getUint32(n * 12, le));

    // Só JPEG comum (YCbCr/RGB) em um bloco: os dados crus usam outra interpretação de cor (32803/34892)
    const jpeg = (um(259) === 6 || um(259) === 7) && (um(262) === 6 || um(262) === 2);
    if (jpeg && campos.get(273)?.length === 1) {
      previas.push({ inicio: um(273), tamanho: um(279), largura: um(256), altura: um(257) });
    }
  }

  const lado = (p: Previa) => Math.max(p.largura, p.altura);
  const maior = previas.sort((x, y) => lado(y) - lado(x))[0];
  if (!maior || lado(maior) < PREVIA_MINIMA) throw new ErroFoto("ProRAW sem versão pronta: exporte como JPEG no app Fotos");

  const inicio = await bytes(b, maior.inicio, 65536);
  if (inicio[0] !== 0xff || inicio[1] !== 0xd8) throw new ErroFoto("ProRAW não reconhecido: exporte como JPEG no app Fotos");
  const jpeg = b.slice(maior.inicio, maior.inicio + maior.tamanho, "image/jpeg");
  if (orientacao === 1 || new TextDecoder("latin1").decode(inicio).includes("Exif\0\0")) return jpeg;

  // A orientação fica no DNG, não no JPEG de dentro: leva junto para a foto em pé não sair deitada
  const exif = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3,
    0, 0, 0, 1, 0, orientacao, 0, 0, 0, 0, 0, 0,
  ]);
  return new Blob([exif, jpeg.slice(2)], { type: "image/jpeg" });
}
