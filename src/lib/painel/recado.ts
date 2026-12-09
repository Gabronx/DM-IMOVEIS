/**
 * Recado de uma página do painel para a lista de imóveis (ex.: "DM013 excluído." depois de apagar no editor).
 * Fica só na memória do navegador e é mostrado uma vez.
 */
let recado: string | null = null;

export function deixarRecado(texto: string) {
  recado = texto;
}

export function pegarRecado() {
  const texto = recado;
  recado = null;
  return texto;
}
