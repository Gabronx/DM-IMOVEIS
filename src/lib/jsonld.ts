/**
 * Serializa dados estruturados (JSON-LD) para dentro de um <script>.
 * Troca "<" por "<": o JSON continua válido e igual para o Google, mas um texto com
 * "</script>" não consegue fechar o bloco e virar HTML da página.
 */
export function jsonLd(dados: unknown) {
  return JSON.stringify(dados).replace(/</g, "\\u003c");
}
