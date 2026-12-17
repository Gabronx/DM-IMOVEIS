/**
 * Mapeia o payload do webhook de leads do Grupo Zap/OLX para o nosso formato de lead.
 * Função pura (sem banco), para ser testável e usada pela rota /api/leads/zap.
 *
 * Doc: https://developers.grupozap.com/webhooks/integration_leads.html
 * Regra: lead de anúncio exige clientListingId (senão o endpoint responde 4xx);
 * lead de financiamento (LEAD_FINANCING / MCMV_OLX) não tem imóvel.
 */
import "server-only";

const LEAD_TYPE_PT: Record<string, string> = {
  CLICK_SCHEDULE: "Agendamento",
  CLICK_WHATSAPP: "Clique no WhatsApp",
  CONTACT_CHAT: "Chat",
  CONTACT_FORM: "Formulário",
  LEAD_FINANCING: "Financiamento",
  PHONE_VIEW: "Visualização de telefone",
  VISIT_REQUEST: "Pedido de visita",
};

export type LeadMapeado = {
  externoId: string;
  nome: string;
  email: string;
  telefone: string;
  mensagem?: string;
  extras: Record<string, string>;
  imovelCodigo: string | null;
};

export type ResultadoMapeamento =
  | { ok: true; lead: LeadMapeado }
  | { ok: false; status: number; erro: string };

const texto = (v: unknown): string => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));

export function mapearLeadZap(payload: unknown): ResultadoMapeamento {
  if (!payload || typeof payload !== "object") {
    return { ok: false, status: 400, erro: "Corpo inválido." };
  }
  const p = payload as Record<string, unknown>;

  const externoId = texto(p.originLeadId);
  if (!externoId) return { ok: false, status: 400, erro: "originLeadId ausente." };

  const leadType = texto(p.leadType);
  const leadOrigin = texto(p.leadOrigin);
  const clientListingId = texto(p.clientListingId);
  const financiamento = leadType === "LEAD_FINANCING" || leadOrigin === "MCMV_OLX";
  if (!financiamento && !clientListingId) {
    return { ok: false, status: 400, erro: "clientListingId ausente para lead de anúncio." };
  }

  const ddd = texto(p.ddd);
  const phone = texto(p.phone);
  const telefone = texto(p.phoneNumber) || (ddd && phone ? `(${ddd}) ${phone}` : phone || ddd) || "(sem telefone)";

  const extras: Record<string, string> = {
    Portal: leadOrigin === "MCMV_OLX" ? "Minha Casa Minha Vida (OLX)" : "Grupo OLX (ZAP / Viva Real)",
  };
  if (leadType) extras["Tipo de lead"] = LEAD_TYPE_PT[leadType] ?? leadType;
  const temperatura = texto(p.temperature);
  if (temperatura) extras["Temperatura"] = temperatura;
  const tt = texto(p.transactionType);
  if (tt) extras["Operação"] = tt === "RENT" ? "Aluguel" : tt === "SELL" ? "Venda" : tt;

  return {
    ok: true,
    lead: {
      externoId,
      nome: texto(p.name) || "Contato do portal",
      email: texto(p.email) || "(sem e-mail)",
      telefone,
      mensagem: texto(p.message) || undefined,
      extras,
      imovelCodigo: clientListingId || null,
    },
  };
}
