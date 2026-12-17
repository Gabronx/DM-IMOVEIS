/**
 * Fotos para os feeds dos portais.
 *
 * As fotos ficam no Storage do Supabase em **webp**. O Grupo Zap (VRSync) só importa
 * **JPG**, então o feed aponta as imagens para a rota /feed/foto.jpg, que busca a webp
 * e devolve JPG na hora. A ImovelWeb aceita webp (usa a URL direta do Storage).
 */

/** URL JPG de uma foto, servida pela rota /feed/foto.jpg (para o VRSync / Grupo Zap). */
export function urlFotoJpgFeed(siteUrl: string, urlFoto: string) {
  return `${siteUrl}/feed/foto.jpg?src=${encodeURIComponent(urlFoto)}`;
}
