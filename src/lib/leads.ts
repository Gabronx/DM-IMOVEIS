import "server-only";
import nodemailer from "nodemailer";
import { supabaseAdmin } from "./supabase/admin";

/**
 * Envio de contatos (leads) dos formulários.
 *
 * 1. Todo contato é gravado no banco (tabela `leads`) e aparece no painel → Contatos.
 *    É a fonte da verdade: se a gravação falha, o visitante vê o erro e pode tentar de novo.
 * 2. Depois, os avisos para a consultora (opcionais, por variáveis de ambiente; ver .env.example):
 *    - LEADS_GMAIL_USUARIO + LEADS_GMAIL_SENHA_APP (+ LEADS_EMAIL_PARA): e-mail enviado pelo próprio
 *      Gmail da DM (senha de app do Google), por SMTP;
 *    - LEADS_WEBHOOK_URL: o mesmo conteúdo em JSON para um CRM / automação.
 *    Um aviso que falha só vai para o log: o contato já está salvo, e mostrar erro ao visitante
 *    faria ele reenviar e duplicar o contato.
 * 3. Cada contato deixa uma linha "[lead] contato recebido id=… origem=…" no log, com o resultado de
 *    cada aviso (ex.: Message-ID do Gmail). Serve de comprovante de recebimento e de envio.
 * Sem banco nem avisos (desenvolvimento), o lead é só registrado no log.
 */

export type Lead = {
  origem: "interesse-imovel" | "anuncie" | "contato" | "portal";
  nome: string;
  email: string;
  telefone: string;
  mensagem?: string;
  imovel?: { codigo: string; titulo: string; url: string };
  extras?: Record<string, string>;
  /** Id do lead no sistema de origem (ex.: originLeadId do Zap); garante que não entre duplicado. */
  externoId?: string;
};

function escapar(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function assunto(l: Lead) {
  if (l.origem === "interesse-imovel" && l.imovel) return `Interesse no imóvel ${l.imovel.codigo} — ${l.nome}`;
  if (l.origem === "anuncie") return `Novo imóvel para anunciar — ${l.nome}`;
  return `Contato pelo site — ${l.nome}`;
}

/** Telefone do visitante no formato do wa.me (55 + DDD + número), ou null se não der para montar. */
export function whatsappDoVisitante(telefone: string) {
  const d = telefone.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

const botao = (href: string, rotulo: string, cor: string) =>
  `<a href="${escapar(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 18px;border-radius:999px;background:${cor};color:#fff;text-decoration:none;font-weight:600">${escapar(rotulo)}</a>`;

export function corpoHtml(l: Lead, siteUrl: string) {
  const linhas: [string, string][] = [
    ["Nome", l.nome],
    ["E-mail", l.email],
    ["Telefone", l.telefone],
    ...(l.imovel ? ([["Imóvel", `${l.imovel.codigo} — ${l.imovel.titulo}`], ["Link", l.imovel.url]] as [string, string][]) : []),
    ...Object.entries(l.extras ?? {}),
    ...(l.mensagem ? ([["Mensagem", l.mensagem]] as [string, string][]) : []),
  ];
  const wa = whatsappDoVisitante(l.telefone);
  const saudacao = `Olá, ${l.nome.split(/\s+/)[0]}! Aqui é da DM Consultoria, recebi seu contato pelo site.`;
  const botoes = [
    wa && botao(`https://wa.me/${wa}?text=${encodeURIComponent(saudacao)}`, "Responder no WhatsApp", "#1f8f4e"),
    botao(`${siteUrl}/painel/contatos`, "Ver no painel", "#0a0907"),
  ]
    .filter(Boolean)
    .join("");
  return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0a0907">
<p style="font-size:16px;margin:0 0 12px">${escapar(assunto(l))}</p>
<table cellpadding="6" style="border-collapse:collapse">${linhas
    .map(([k, v]) => `<tr><td style="color:#5d5e6b;vertical-align:top">${escapar(k)}</td><td>${escapar(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>
<p style="margin:16px 0 0">${botoes}</p>
<p style="margin:12px 0 0;color:#5d5e6b;font-size:12px">Para responder por e-mail, é só usar "Responder": vai direto para ${escapar(l.email)}.</p>
</div>`;
}

async function enviarEmail(lead: Lead, siteUrl: string): Promise<string> {
  const usuario = process.env.LEADS_GMAIL_USUARIO!;
  const transporte = nodemailer.createTransport({
    service: "gmail",
    auth: { user: usuario, pass: process.env.LEADS_GMAIL_SENHA_APP!.replace(/\s+/g, "") },
    // Sem limite, um Gmail fora do ar deixaria o visitante esperando o formulário.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const info = await transporte.sendMail({
    from: { name: "Site DM Consultoria", address: usuario },
    to: (process.env.LEADS_EMAIL_PARA || usuario).split(",").map((e) => e.trim()),
    replyTo: lead.email,
    subject: assunto(lead),
    html: corpoHtml(lead, siteUrl),
  });
  // Identificador do e-mail no Gmail (cabeçalho Message-ID): prova de envio, sem dado pessoal.
  return `e-mail aceito pelo Gmail (${info.accepted.length} destinatário(s), ${info.messageId})`;
}

/**
 * Teto de avisos por e-mail, contado pelos contatos gravados: protege a conta Gmail da DM (limite do
 * Google: 500/dia; estourar bloqueia o envio da conta). Acima do teto o contato continua gravado no
 * painel; só o e-mail deixa de sair até a contagem baixar.
 */
const EMAILS_POR_HORA = 30;
const EMAILS_POR_DIA = 300;

async function emailLiberado(banco: NonNullable<ReturnType<typeof supabaseAdmin>>) {
  const desde = (ms: number) => new Date(Date.now() - ms).toISOString();
  const contar = (ms: number) =>
    banco.from("leads").select("id", { count: "exact", head: true }).gte("criado_em", desde(ms));
  const [hora, dia] = await Promise.all([contar(3_600_000), contar(86_400_000)]);
  // Erro na contagem não segura o aviso: melhor avisar a mais do que deixar de avisar.
  if ((hora.count ?? 0) > EMAILS_POR_HORA) return `${hora.count} contatos na última hora`;
  if ((dia.count ?? 0) > EMAILS_POR_DIA) return `${dia.count} contatos nas últimas 24 h`;
  return null;
}

async function enviarWebhook(lead: Lead): Promise<string> {
  const r = await fetch(process.env.LEADS_WEBHOOK_URL!, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...lead, recebidoEm: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error(`Webhook respondeu ${r.status}`);
  return `webhook respondeu ${r.status}`;
}

export async function enviarLead(lead: Lead) {
  const { LEADS_GMAIL_USUARIO, LEADS_GMAIL_SENHA_APP, LEADS_WEBHOOK_URL } = process.env;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/+$/, "");

  const banco = supabaseAdmin();
  let id: string | null = null;
  if (banco) {
    // Idempotência: lead de origem externa (portal) que já chegou antes não entra de novo
    // nem dispara aviso. Protege contra os reenvios do webhook.
    if (lead.externoId) {
      const { data: existente } = await banco.from("leads").select("id").eq("externo_id", lead.externoId).maybeSingle();
      if (existente) {
        console.info(`[lead] duplicado ignorado externo_id=${lead.externoId} origem=${lead.origem}`);
        return;
      }
    }
    const { data, error } = await banco
      .from("leads")
      .insert({
        origem: lead.origem,
        nome: lead.nome,
        email: lead.email,
        telefone: lead.telefone,
        mensagem: lead.mensagem ?? null,
        imovel_codigo: lead.imovel?.codigo ?? null,
        extras: lead.extras ?? {},
        externo_id: lead.externoId ?? null,
      })
      .select("id")
      .single();
    // 23505 = violação de índice único (externo_id): outro envio do mesmo lead passou primeiro.
    if (error?.code === "23505") {
      console.info(`[lead] duplicado ignorado externo_id=${lead.externoId} origem=${lead.origem}`);
      return;
    }
    if (error) throw new Error(`Banco: ${error.message}`);
    id = data.id;
  }

  const avisos: [string, Promise<string>][] = [];
  const emailPausado = banco && LEADS_GMAIL_USUARIO && LEADS_GMAIL_SENHA_APP ? await emailLiberado(banco) : null;
  if (emailPausado) console.warn(`[lead] aviso por e-mail pausado (${emailPausado}); o contato está no painel`);
  else if (LEADS_GMAIL_USUARIO && LEADS_GMAIL_SENHA_APP) avisos.push(["e-mail", enviarEmail(lead, siteUrl)]);
  if (LEADS_WEBHOOK_URL) avisos.push(["webhook", enviarWebhook(lead)]);

  if (!banco && avisos.length === 0) {
    // Sem banco nem avisos configurados (desenvolvimento): só registra no log.
    console.info("[lead] (sem envio configurado)", assunto(lead));
    return;
  }

  const resultados = await Promise.allSettled(avisos.map(([, p]) => p));
  const falhas = resultados.flatMap((r, i) => (r.status === "rejected" ? [`${avisos[i][0]}: ${String(r.reason)}`] : []));
  const enviados = resultados.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  // Registro de cada contato no log do Netlify (Functions → Next.js Server Handler, buscar "[lead]"),
  // para comprovar quando chegou e se o aviso saiu. Só o id do banco e a origem: nada de nome,
  // e-mail ou telefone do visitante no log (LGPD).
  const ref = `id=${id ?? "sem banco"} origem=${lead.origem}`;
  console.info(`[lead] contato recebido ${ref}`, enviados.length ? enviados : avisos.length ? "" : "(nenhum aviso configurado)");
  if (falhas.length) console.error(`[lead] aviso não enviado ${ref} (o contato está salvo no painel)`, falhas);
  // Sem banco, o aviso é o único registro: se todos falharam, o visitante precisa saber.
  if (!banco && falhas.length === avisos.length) throw new Error(falhas.join("; "));
}

/* ---------- Validação e antispam ---------- */

export function validarContato(dados: FormData) {
  const nome = String(dados.get("nome") ?? "").trim();
  const email = String(dados.get("email") ?? "").trim();
  const telefone = String(dados.get("telefone") ?? "").trim();
  const erros: Record<string, string> = {};
  // Limites de tamanho: sem eles, um envio podia gravar ~1 MB em cada campo (e repetir no e-mail).
  if (nome.length < 2) erros.nome = "Informe seu nome.";
  else if (nome.length > 120) erros.nome = "Nome muito longo.";
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) erros.email = "Informe um e-mail válido.";
  const digitos = telefone.replace(/\D/g, "").length;
  if (digitos < 10 || digitos > 15 || telefone.length > 30) erros.telefone = "Informe um telefone com DDD.";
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
