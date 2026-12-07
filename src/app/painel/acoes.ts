"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { exigirUsuario, type StatusImovel } from "@/lib/painel/dados";
import { slugImovel } from "@/lib/slug";
import { BUCKET_FOTOS } from "@/lib/supabase/config";

/** Avisa o site que os imóveis mudaram: a próxima visita já vê a versão nova. */
function atualizarSite() {
  updateTag("imoveis");
  revalidatePath("/painel", "layout");
}

/* ------------------------------------------------------------ Login ---- */

/** `destino`: login aceito; o navegador abre o painel numa navegação normal (ver FormEntrar). */
export type EstadoLogin = { erro?: string; destino?: string };

export async function entrar(_: EstadoLogin, dados: FormData): Promise<EstadoLogin> {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  const volta = String(dados.get("volta") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha." };

  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) {
    return {
      erro: error.message.includes("Invalid login")
        ? "E-mail ou senha incorretos."
        : "Não foi possível entrar agora. Tente de novo em instantes.",
    };
  }
  // Sem redirect() aqui: no Netlify, renderizar o painel inteiro na mesma resposta do login dava erro 500.
  return { destino: volta.startsWith("/painel") && !volta.startsWith("/painel/entrar") ? volta : "/painel" };
}

export async function sair() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut();
  redirect("/painel/entrar");
}

/* ---------------------------------------------------------- Imóveis ---- */

export type EstadoImovel = { erro?: string; erros?: Record<string, string>; salvo?: boolean };

const texto = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
/** "1.250.000,50" → 1250000.5 ; vazio → null */
function numero(d: FormData, k: string) {
  const v = texto(d, k).replace(/[^\d,.-]/g, "");
  if (!v) return null;
  const normalizado = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v.replace(/\.(?=\d{3}(\D|$))/g, "");
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}
const inteiro = (d: FormData, k: string) => {
  const n = numero(d, k);
  return n == null ? null : Math.max(0, Math.round(n));
};

async function proximoCodigo(supabase: Awaited<ReturnType<typeof supabaseServidor>>) {
  const { data } = await supabase.from("imoveis").select("codigo").ilike("codigo", "DM%");
  const maior = (data ?? []).reduce((m, { codigo }) => Math.max(m, Number(codigo.replace(/\D/g, "")) || 0), 0);
  return `DM${String(maior + 1).padStart(3, "0")}`;
}

function lerCampos(d: FormData) {
  const erros: Record<string, string> = {};
  const campos = {
    status: (texto(d, "status") || "rascunho") as StatusImovel,
    finalidade: texto(d, "finalidade") === "aluguel" ? "aluguel" : "venda",
    tipo: texto(d, "tipo"),
    titulo: texto(d, "titulo"),
    descricao: texto(d, "descricao"),
    preco: numero(d, "preco"),
    condominio: numero(d, "condominio"),
    iptu: numero(d, "iptu"),
    bairro: texto(d, "bairro"),
    cidade: texto(d, "cidade") || "Curitiba",
    uf: (texto(d, "uf") || "PR").toUpperCase().slice(0, 2),
    quartos: inteiro(d, "quartos"),
    suites: inteiro(d, "suites"),
    banheiros: inteiro(d, "banheiros"),
    vagas: inteiro(d, "vagas"),
    area_util: numero(d, "area_util"),
    area_total: numero(d, "area_total"),
    andar: texto(d, "andar") || null,
    comodidades: d.getAll("comodidades").map(String),
    latitude: numero(d, "latitude"),
    longitude: numero(d, "longitude"),
    destaque: d.get("destaque") === "on",
    ordem_destaque: inteiro(d, "ordem_destaque"),
  };
  if (!campos.tipo) erros.tipo = "Escolha o tipo.";
  // Rascunho pode ficar incompleto; para publicar, o anúncio precisa do mínimo.
  if (campos.status === "publicado") {
    if (campos.titulo.length < 5) erros.titulo = "Escreva um título para publicar.";
    if (!campos.bairro) erros.bairro = "Informe o bairro para publicar.";
  }
  return { campos, erros };
}

export async function atualizarImovel(id: string, _: EstadoImovel, d: FormData): Promise<EstadoImovel> {
  const { supabase } = await exigirUsuario();
  const { campos, erros } = lerCampos(d);
  if (Object.keys(erros).length) return { erros };

  const { data: atual } = await supabase.from("imoveis").select("codigo, fotos(count)").eq("id", id).single();
  if (!atual) return { erro: "Imóvel não encontrado." };
  const totalFotos = (atual.fotos as unknown as { count: number }[])?.[0]?.count ?? 0;
  if (campos.status === "publicado" && totalFotos === 0) {
    return { erro: "Adicione pelo menos uma foto antes de publicar." };
  }

  const { error } = await supabase
    .from("imoveis")
    .update({ ...campos, slug: slugImovel({ ...campos, codigo: atual.codigo }) })
    .eq("id", id);
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  atualizarSite();
  return { salvo: true };
}

/**
 * Apaga arquivos do Storage com a chave secreta (só depois de exigirUsuario()). A sessão da
 * consultora não consegue: o Storage exige permissão de leitura para apagar e o bucket não a dá
 * para ela. O remove() não acusava erro e apagava zero arquivos, deixando fotos órfãs.
 */
async function apagarArquivos(caminhos: string[]) {
  if (!caminhos.length) return;
  const admin = supabaseAdmin();
  const { error } = admin
    ? await admin.storage.from(BUCKET_FOTOS).remove(caminhos)
    : { error: new Error("SUPABASE_SECRET_KEY não configurada") };
  // Não impede a exclusão: um arquivo que sobrar só ocupa espaço (o backup mostra os órfãos).
  if (error) console.error("Fotos não apagadas do Storage:", error.message, caminhos);
}

export async function excluirImovel(id: string) {
  const { supabase } = await exigirUsuario();
  const { data: fotos } = await supabase.from("fotos").select("caminho").eq("imovel_id", id);
  await apagarArquivos((fotos ?? []).map((f) => f.caminho));
  await supabase.from("imoveis").delete().eq("id", id);
  atualizarSite();
  return { destino: "/painel" };
}

/** Botão "+": cria um rascunho vazio e abre direto no editor (as fotos já podem ser enviadas). */
export async function novoRascunho() {
  const { supabase } = await exigirUsuario();
  // Dois cliques seguidos podem calcular o mesmo código: se der "valor repetido" (23505), tenta o próximo.
  for (let tentativa = 1; ; tentativa++) {
    const codigo = await proximoCodigo(supabase);
    const { data, error } = await supabase
      .from("imoveis")
      .insert({ codigo, slug: `rascunho-${codigo.toLowerCase()}`, status: "rascunho", tipo: "Apartamento", titulo: "", bairro: "" })
      .select("id")
      .single();
    if (error?.code === "23505" && tentativa < 3) continue;
    if (error) throw new Error(`Não foi possível criar o imóvel: ${error.message}`);
    // O cliente abre o editor (redirect() aqui renderizava a página na resposta da ação: erro 500 no Netlify).
    return { destino: `/painel/imoveis/${data.id}` };
  }
}

/** Ações rápidas do card (painel): publicar, ocultar como vendido/alugado, voltar a rascunho. */
export async function alterarStatus(id: string, status: StatusImovel) {
  const { supabase } = await exigirUsuario();
  if (status === "publicado") {
    const { data } = await supabase.from("imoveis").select("titulo, bairro, fotos(count)").eq("id", id).single();
    const fotos = (data?.fotos as unknown as { count: number }[])?.[0]?.count ?? 0;
    if (!data || !data.titulo || !data.bairro || fotos === 0) {
      return { erro: "Para publicar, o imóvel precisa de título, bairro e pelo menos uma foto." };
    }
  }
  const { error } = await supabase.from("imoveis").update({ status }).eq("id", id);
  if (error) return { erro: error.message };
  atualizarSite();
  return { ok: true };
}

export async function alternarDestaque(id: string, destaque: boolean) {
  const { supabase } = await exigirUsuario();
  const { error } = await supabase.from("imoveis").update({ destaque }).eq("id", id);
  if (error) return { erro: error.message };
  atualizarSite();
  return { ok: true };
}

/** "✕" na miniatura: apaga o arquivo do Storage e a linha da foto. */
export async function apagarFoto(id: string) {
  const { supabase } = await exigirUsuario();
  const { data } = await supabase.from("fotos").select("caminho").eq("id", id).single();
  if (!data) return { erro: "Foto não encontrada." };
  await apagarArquivos([data.caminho]);
  const { error } = await supabase.from("fotos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a foto." };
  atualizarSite();
  return { ok: true };
}

/** Chamado pelo painel depois de enviar, reordenar, legendar ou apagar fotos (feito direto do navegador). */
export async function fotosAlteradas() {
  await exigirUsuario();
  atualizarSite();
}

/* --------------------------------------------------------- Contatos ---- */

export async function marcarLead(id: string, lido: boolean) {
  const { supabase } = await exigirUsuario();
  await supabase.from("leads").update({ lido }).eq("id", id);
  revalidatePath("/painel", "layout");
}

export async function excluirLead(id: string) {
  const { supabase } = await exigirUsuario();
  await supabase.from("leads").delete().eq("id", id);
  revalidatePath("/painel", "layout");
}
