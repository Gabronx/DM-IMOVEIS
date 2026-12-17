/**
 * Webhook de leads do Grupo Zap/OLX.
 *
 * O portal envia 1 POST JSON por lead; a gente grava em Contatos do painel.
 * Doc: https://developers.grupozap.com/webhooks/integration_leads.html
 *
 * - Autenticação (quando ZAP_WEBHOOK_SECRET estiver definido): header
 *   `Authorization: Basic base64(usuario:SECRET_KEY)` — comparamos a senha com a
 *   Secret Key que o Zap envia na homologação. Sem o secret configurado (antes da
 *   homologação), aceitamos para permitir a validação do endpoint.
 * - Resposta: 2xx = sucesso; 4xx/5xx = falha (o Zap reenvia até 3x). Idempotente
 *   por originLeadId (ver enviarLead/externo_id).
 * - Só grava/avisa em produção: em dev é "dry-run" (não escrever na base real).
 */
import { timingSafeEqual } from "node:crypto";
import { enviarLead } from "@/lib/leads";
import { mapearLeadZap } from "@/lib/leads-zap";
import { getImovelPorCodigo, urlImovel } from "@/lib/imoveis";
import { empresa } from "@/content/site";

function senhaConfere(recebida: string, esperada: string) {
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Lê o header `Authorization: Basic ...` e confere a senha (parte após o ":") com o secret. */
function autorizado(authHeader: string | null, secret: string) {
  const m = /^Basic\s+(.+)$/i.exec((authHeader ?? "").trim());
  if (!m) return false;
  let decodificado = "";
  try {
    decodificado = Buffer.from(m[1], "base64").toString("utf8");
  } catch {
    return false;
  }
  const i = decodificado.indexOf(":");
  const senha = i >= 0 ? decodificado.slice(i + 1) : decodificado;
  return senhaConfere(senha, secret);
}

export async function POST(request: Request) {
  const secret = process.env.ZAP_WEBHOOK_SECRET;
  if (secret && !autorizado(request.headers.get("authorization"), secret)) {
    return new Response("Não autorizado.", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response("JSON inválido.", { status: 400 });
  }

  const r = mapearLeadZap(payload);
  if (!r.ok) return new Response(r.erro, { status: r.status });

  // Fora de produção não escrevemos na base real (que é a mesma de produção).
  if (process.env.NODE_ENV !== "production") {
    console.info(`[leads/zap] dry-run (fora de produção) externo_id=${r.lead.externoId}`);
    return new Response("OK (dry-run)", { status: 200 });
  }

  try {
    const imovel = r.lead.imovelCodigo ? await getImovelPorCodigo(r.lead.imovelCodigo) : null;
    await enviarLead({
      origem: "portal",
      externoId: r.lead.externoId,
      nome: r.lead.nome,
      email: r.lead.email,
      telefone: r.lead.telefone,
      mensagem: r.lead.mensagem,
      extras: r.lead.extras,
      imovel: r.lead.imovelCodigo
        ? {
            codigo: r.lead.imovelCodigo,
            titulo: imovel?.titulo ?? "",
            url: imovel ? `${empresa.siteUrl}${urlImovel(imovel)}` : "",
          }
        : undefined,
    });
    return new Response("OK", { status: 200 });
  } catch (e) {
    // 5xx: o Zap reenvia (até 3x). O lead não se perde.
    console.error("[leads/zap] falha ao processar", e);
    return new Response("Erro ao processar o lead.", { status: 500 });
  }
}
