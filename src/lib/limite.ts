import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getStore } from "@netlify/blobs";

/**
 * Limite de envios dos formulários públicos por visitante, contra robôs que enchem o painel e a
 * cota do Gmail da DM (500 e-mails/dia).
 *
 * - Conta os envios por endereço de internet (IP) na hora atual, no Netlify Blobs.
 * - O IP não é guardado: vira um código (SHA-256 com a chave secreta como "sal"), impossível de
 *   reverter. Nenhum dado pessoal fica salvo aqui.
 * - 8 por hora: uma pessoa real manda 1 ou 2; operadoras de celular às vezes põem muitos clientes no
 *   mesmo IP, por isso o limite não é menor.
 * - Se o contador falhar (fora do Netlify, Blobs fora do ar), NÃO bloqueia: perder um contato real é
 *   pior que deixar passar um envio a mais.
 */
const POR_HORA = 8;

async function ipDoVisitante() {
  const h = await headers();
  return h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

/** `true` = pode enviar; `false` = passou do limite nesta hora. */
export async function dentroDoLimite(): Promise<boolean> {
  const ip = await ipDoVisitante();
  return ip ? registrarEnvio(ip) : true;
}

/** Conta um envio do IP na hora atual (separado para testar sem uma requisição do Next). */
export async function registrarEnvio(ip: string): Promise<boolean> {
  const chave = createHash("sha256")
    .update(`${process.env.SUPABASE_SECRET_KEY ?? ""}|${ip}`)
    .digest("hex")
    .slice(0, 40);
  const hora = new Date().toISOString().slice(0, 13); // ex.: 2026-12-08T21 (UTC)

  try {
    const store = getStore({ name: "limite-formularios", consistency: "strong" });
    const salvo = (await store.get(chave, { type: "json" })) as { hora: string; n: number } | null;
    const n = salvo?.hora === hora ? salvo.n : 0;
    if (n >= POR_HORA) {
      console.warn(`[limite] envio recusado: ${POR_HORA} envios nesta hora do mesmo endereço (${chave.slice(0, 8)})`);
      return false;
    }
    await store.setJSON(chave, { hora, n: n + 1 });
    console.info(`[limite] envio ${n + 1}/${POR_HORA} nesta hora (${chave.slice(0, 8)})`);
    return true;
  } catch (e) {
    // Em desenvolvimento não há Blobs (MissingBlobsEnvironmentError): sem log. No Netlify, avisa.
    if ((e as Error)?.name !== "MissingBlobsEnvironmentError" || process.env.SITE_ID) {
      console.error("[limite] contador indisponível; envio liberado", e);
    }
    return true;
  }
}
