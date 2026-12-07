/**
 * Recebe os relatórios de violação da Content-Security-Policy (diretiva report-uri em
 * next.config.ts) e registra uma linha no log das funções do Netlify. Não grava nada: é só para
 * descobrir uma origem esquecida (algo que o navegador bloqueou).
 * Qualquer um pode enviar para cá, por isso o corpo é limitado e só campos conhecidos são lidos.
 */
const LIMITE = 8 * 1024;
const curto = (v: unknown) => String(v ?? "").slice(0, 200);

export async function POST(request: Request) {
  const corpo = (await request.text()).slice(0, LIMITE);
  try {
    const relatorio = JSON.parse(corpo)?.["csp-report"];
    if (relatorio) {
      console.warn(
        "Violação de CSP:",
        JSON.stringify({
          pagina: curto(relatorio["document-uri"]),
          bloqueado: curto(relatorio["blocked-uri"]),
          diretiva: curto(relatorio["effective-directive"] ?? relatorio["violated-directive"]),
          origem: curto(relatorio["source-file"]),
        }),
      );
    }
  } catch {
    // Corpo que não é um relatório: ignora.
  }
  return new Response(null, { status: 204 });
}
