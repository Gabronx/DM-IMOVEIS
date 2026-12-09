/** Preparo das fotos no navegador da consultora, antes do envio: reduz, aplica a marca d'água e comprime. */

/** Lado maior das fotos guardadas: nítido em tela cheia e leve (foto de celular de 6 MB vira ~400 KB). */
const LADO_MAXIMO = 2400;

/** BRANCO3 já com a transparência e a sombra suave (para aparecer em parede clara) gravadas no arquivo. */
const MARCA = "/img/marca-dagua.png";
/** Largura da marca em relação à foto. A altura limita as panorâmicas, para a marca não crescer demais. */
const LARGURA_MARCA = 0.32;

let marca: Promise<ImageBitmap> | null = null;

/** Baixa a marca uma vez só. Se falhar, a próxima foto tenta de novo. */
function carregarMarca() {
  marca ??= fetch(MARCA)
    .then((r) => {
      if (!r.ok) throw new Error("Marca d'água indisponível.");
      return r.blob();
    })
    .then((b) => createImageBitmap(b))
    .catch((e) => {
      marca = null;
      throw e;
    });
  return marca;
}

/** Sem a marca, dá erro e a foto não é enviada: nenhuma foto vai ao site sem marca por acidente. */
export async function prepararFoto(arquivo: Blob) {
  const logo = await carregarMarca();
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();

  // No centro: continua visível nos cards, que cortam as bordas da foto
  const l = Math.min(largura, (altura * 4) / 3) * LARGURA_MARCA;
  const a = (l * logo.height) / logo.width;
  ctx.drawImage(logo, (largura - l) / 2, (altura - a) / 2, l, a);

  const gerar = (tipo: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.85));
  let blob = await gerar("image/webp");
  let extensao = "webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await gerar("image/jpeg");
    extensao = "jpg";
  }
  if (!blob) throw new Error("Não foi possível processar a imagem.");
  return { blob, extensao, largura, altura };
}
