/**
 * Converte uma foto do Storage (webp) para JPG na hora — o VRSync (Grupo Zap) só
 * importa JPG. Uso: /feed/foto.jpg?src=<url pública da foto no Supabase>.
 *
 * Só aceita URLs do nosso bucket público do Supabase (evita virar um conversor
 * aberto para qualquer imagem da internet). A resposta é cacheada "para sempre":
 * a URL da foto muda quando a imagem muda (o caminho no Storage é único por upload).
 */
import sharp from "sharp";
import { SUPABASE_URL } from "@/lib/supabase/config";

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get("src");
  const prefixo = SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/` : "";

  if (!src || !prefixo || !src.startsWith(prefixo)) {
    return new Response("Parâmetro 'src' inválido.", { status: 400 });
  }

  const origem = await fetch(src);
  if (!origem.ok) {
    return new Response("Foto não encontrada.", { status: 404 });
  }

  try {
    const entrada = Buffer.from(await origem.arrayBuffer());
    const jpeg = await sharp(entrada).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(jpeg), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Falha ao converter a imagem.", { status: 502 });
  }
}
