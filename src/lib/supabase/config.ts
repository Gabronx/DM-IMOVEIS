/** Endereço e chave pública do Supabase (podem ir para o navegador). */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_CHAVE_PUBLICA = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_CHAVE_PUBLICA);

/** Bucket das fotos dos imóveis (ver supabase/migrations). */
export const BUCKET_FOTOS = "imoveis";

/** URL pública de uma foto guardada no Storage. */
export function urlFoto(caminho: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_FOTOS}/${caminho}`;
}
