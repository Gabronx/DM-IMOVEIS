import "server-only";
import { supabaseAdmin } from "./supabase/admin";

/**
 * Envio de contatos (leads) dos formulários.
 *
 * Todo contato é guardado no banco (tabela `leads`) e aparece no painel → Contatos.
 * Além disso, opcionalmente, por variáveis de ambiente (ver .env.example):
 *  - RESEND_API_KEY + LEADS_EMAIL_PARA (+ LEADS_EMAIL_DE): envia por e-mail via Resend.
 *  - LEADS_WEBHOOK_URL: envia o mesmo conteúdo em JSON para um CRM / automação.
 * Sem nenhuma configuração (ambiente de desenvolvimento), o lead é só registrado no log.
 */

export type Lead = {
  origem: "interesse-imovel" | "anuncie" | "contato";
  nome: string;
  email: string;
  telefone: string;
  mensagem?: string;
  imovel?: { codigo: string; titulo: string; url: string };
  extras?: Record<string, string>;
};

function escapar(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function assunto(l: Lead) {
  if (l.origem === "interesse-imovel" && l.imovel) return `Interesse no imóvel ${l.imovel.codigo} — ${l.nome}`;
  if (l.origem === "anuncie") return `Novo imóvel para anunciar — ${l.nome}`;
  return `Contato pelo site — ${l.nome}`;
}

function corpoHtml(l: Lead) {
  const linhas: [string, string][] = [
    ["Nome", l.nome],
    ["E-mail", l.email],
    ["Telefone", l.telefone],
    ...(l.imovel ? ([["Imóvel", `${l.imovel.codigo} — ${l.imovel.titulo}`], ["Link", l.imovel.url]] as [string, string][]) : []),
    ...Object.entries(l.extras ?? {}),
    ...(l.mensagem ? ([["Mensagem", l.mensagem]] as [string, string][]) : []),
  ];
  return `<table cellpadding="6" style="font-family:sans-serif;font-size:14px">${linhas
    .map(([k, v]) => `<tr><td style="color:#5d5e6b;vertical-align:top">${escapar(k)}</td><td>${escapar(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
}

export async function enviarLead(lead: Lead) {
  const { RESEND_API_KEY, LEADS_EMAIL_PARA, LEADS_EMAIL_DE, LEADS_WEBHOOK_URL } = process.env;
  const tarefas: Promise<unknown>[] = [];

  const banco = supabaseAdmin();
  if (banco) {
    tarefas.push(
      Promise.resolve(
        banco.from("leads").insert({
          origem: lead.origem,
          nome: lead.nome,
          email: lead.email,
          telefone: lead.telefone,
          mensagem: lead.mensagem ?? null,
          imovel_codigo: lead.imovel?.codigo ?? null,
          extras: lead.extras ?? {},
        }),
      ).then(({ error }) => {
        if (error) throw new Error(`Banco: ${error.message}`);
      }),
    );
  }

  if (RESEND_API_KEY && LEADS_EMAIL_PARA) {
    tarefas.push(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: LEADS_EMAIL_DE ?? "Site DM <site@dmconsultimoveis.com.br>",
          to: LEADS_EMAIL_PARA.split(",").map((s) => s.trim()),
          reply_to: lead.email,
          subject: assunto(lead),
          html: corpoHtml(lead),
        }),
      }).then((r) => {
        if (!r.ok) throw new Error(`Resend respondeu ${r.status}`);
      }),
    );
  }

  if (LEADS_WEBHOOK_URL) {
    tarefas.push(
      fetch(LEADS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lead, recebidoEm: new Date().toISOString() }),
      }).then((r) => {
        if (!r.ok) throw new Error(`Webhook respondeu ${r.status}`);
      }),
    );
  }

  if (tarefas.length === 0) {
    // Sem banco nem e-mail configurados (desenvolvimento): só registra no log.
    console.info("[lead] (sem envio configurado)", assunto(lead));
    return;
  }

  await Promise.all(tarefas);
}

/* ---------- Validação e antispam ---------- */

export function validarContato(dados: FormData) {
  const nome = String(dados.get("nome") ?? "").trim();
  const email = String(dados.get("email") ?? "").trim();
  const telefone = String(dados.get("telefone") ?? "").trim();
  const erros: Record<string, string> = {};
  if (nome.length < 2) erros.nome = "Informe seu nome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) erros.email = "Informe um e-mail válido.";
  if (telefone.replace(/\D/g, "").length < 10) erros.telefone = "Informe um telefone com DDD.";
  if (dados.get("consentimento") !== "on") erros.consentimento = "É preciso concordar para enviarmos o contato.";
  const consentimento = dados.get("consentimento") === "on" ? "on" : "";
  return { nome, email, telefone, consentimento, erros };
}

/** Tempo mínimo (ms) entre a abertura da página e o envio. */
const TEMPO_MINIMO = 3000;

/**
 * Antispam sem captcha:
 * - `"robo"`: o campo invisível (honeypot) veio preenchido. Só robô preenche; finge sucesso.
 * - `"rapido"`: enviado menos de 3 s depois de a página abrir (ou sem a medição). Pode ser
 *   gente com preenchimento automático, então nunca finge sucesso: pede para reenviar.
 * `decorrido` é medido no navegador (`performance.now()`), sem depender do relógio do aparelho.
 */
export function verificarSpam(dados: FormData): "robo" | "rapido" | null {
  if (String(dados.get("site") ?? "") !== "") return "robo";
  const decorrido = Number(dados.get("decorrido"));
  if (!Number.isFinite(decorrido) || decorrido < TEMPO_MINIMO) return "rapido";
  return null;
}
