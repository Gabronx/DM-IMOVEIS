"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { exigirUsuario, type StatusImovel } from "@/lib/painel/dados";
import { slugImovel } from "@/lib/slug";
import { BUCKET_FOTOS } from "@/lib/supabase/config";

/** Avisa o site que os imóveis mudaram: a próxima visita já vê a versão nova. */
function atualizarSite() {
  updateTag("imoveis");
  revalidatePath("/painel", "layout");
}

/* ------------------------------------------------------------ Login ---- */

export type EstadoLogin = { erro?: string };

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
  redirect(volta.startsWith("/painel") ? volta : "/painel");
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
  if (campos.titulo.length < 5) erros.titulo = "Escreva um título para o anúncio.";
  if (!campos.bairro) erros.bairro = "Informe o bairro.";
  return { campos, erros };
}

export async function criarImovel(_: EstadoImovel, d: FormData): Promise<EstadoImovel> {
  const { supabase } = await exigirUsuario();
  const { campos, erros } = lerCampos(d);
  if (Object.keys(erros).length) return { erros };

  const codigo = (texto(d, "codigo") || (await proximoCodigo(supabase))).toUpperCase();
  const { data, error } = await supabase
    .from("imoveis")
    .insert({ ...campos, codigo, slug: slugImovel({ ...campos, codigo }) })
    .select("id")
    .single();
  if (error) {
    return { erro: error.code === "23505" ? `Já existe um imóvel com o código ${codigo}.` : `Não foi possível salvar: ${error.message}` };
  }
  atualizarSite();
  redirect(`/painel/imoveis/${data.id}?novo=1`);
}

export async function atualizarImovel(id: string, _: EstadoImovel, d: FormData): Promise<EstadoImovel> {
  const { supabase } = await exigirUsuario();
  const { campos, erros } = lerCampos(d);
  if (Object.keys(erros).length) return { erros };

  const { data: atual } = await supabase.from("imoveis").select("codigo").eq("id", id).single();
  if (!atual) return { erro: "Imóvel não encontrado." };

  const { error } = await supabase
    .from("imoveis")
    .update({ ...campos, slug: slugImovel({ ...campos, codigo: atual.codigo }) })
    .eq("id", id);
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  atualizarSite();
  return { salvo: true };
}

export async function excluirImovel(id: string) {
  const { supabase } = await exigirUsuario();
  const { data: fotos } = await supabase.from("fotos").select("caminho").eq("imovel_id", id);
  if (fotos?.length) await supabase.storage.from(BUCKET_FOTOS).remove(fotos.map((f) => f.caminho));
  await supabase.from("imoveis").delete().eq("id", id);
  atualizarSite();
  redirect("/painel");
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
