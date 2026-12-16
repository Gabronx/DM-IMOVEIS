"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { exigirUsuario, type StatusImovel } from "@/lib/painel/dados";
import { slugImovel } from "@/lib/slug";
import { BUCKET_FOTOS } from "@/lib/supabase/config";
import { consultarCep, localizar, soDigitosCep, type EnderecoCep } from "@/lib/painel/endereco";

/** Avisa o site que os imóveis mudaram: a próxima visita já vê a versão nova. */
function atualizarSite() {
  updateTag("imoveis");
  revalidatePath("/painel", "layout");
}

/** A página inicial mostra no máximo 6 destaques (2 linhas de 3). */
const LIMITE_DESTAQUES = 6;
const AVISO_LIMITE = `O limite de destaques na página inicial foi atingido! (${LIMITE_DESTAQUES}/${LIMITE_DESTAQUES})`;

/** Quantos outros imóveis já estão em destaque (rascunhos e vendidos não contam: não aparecem no site). */
async function destaquesOcupados(supabase: Awaited<ReturnType<typeof supabaseServidor>>, exceto: string) {
  const { count } = await supabase
    .from("imoveis")
    .select("id", { count: "exact", head: true })
    .eq("destaque", true)
    .in("status", ["publicado", "reservado"])
    .neq("id", exceto);
  return count ?? 0;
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

export type EstadoImovel = {
  erro?: string;
  erros?: Record<string, string>;
  salvo?: boolean;
  /** Salvou, mas algo merece atenção (ex.: endereço não achado no mapa). */
  aviso?: string;
  /** Coordenadas gravadas, para o editor mostrar no "Ajuste fino". */
  coordenadas?: [number, number] | null;
};

const texto = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
/** "1.250.000,50" → 1250000.5 ; vazio → null */
function numero(d: FormData, k: string) {
  const v = texto(d, k).replace(/[^\d,.-]/g, "");
  if (!v) return null;
  const normalizado = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v.replace(/\.(?=\d{3}(\D|$))/g, "");
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}
/** Latitude/longitude: "-25,437" ou "-25.437" (aqui o ponto é sempre decimal, nunca milhar). */
function coordenada(d: FormData, k: string) {
  const v = texto(d, k).replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= 180 ? n : null;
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
    finalidade: "venda" as const,
    tipo: texto(d, "tipo"),
    titulo: texto(d, "titulo"),
    descricao: texto(d, "descricao"),
    preco: numero(d, "preco"),
    condominio: numero(d, "condominio"),
    iptu: numero(d, "iptu"),
    cep: soDigitosCep(texto(d, "cep")).replace(/^(\d{5})(\d{3})$/, "$1-$2") || null,
    logradouro: texto(d, "logradouro").slice(0, 160) || null,
    numero: texto(d, "numero").slice(0, 20) || null,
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
    face_solar: (["norte", "sul", "leste", "oeste"] as const).find((f) => f === texto(d, "face_solar")) ?? null,
    aceita_permuta: d.get("aceita_permuta") === "on",
    exclusivo: d.get("exclusivo") === "on",
    comodidades: d.getAll("comodidades").map(String),
    latitude: coordenada(d, "latitude"),
    longitude: coordenada(d, "longitude"),
    destaque: d.get("destaque") === "on",
    // Sem destaque, o campo fica bloqueado e não é enviado: mantém a posição gravada para quando voltar a ser destaque
    ...(d.get("destaque") === "on" && { ordem_destaque: inteiro(d, "ordem_destaque") }),
  };
  if (!campos.tipo) erros.tipo = "Escolha o tipo.";
  // Rascunho pode ficar incompleto; para aparecer no site (publicado ou reservado), o anúncio precisa do mínimo.
  if (campos.status === "publicado" || campos.status === "reservado") {
    if (campos.titulo.length < 5) erros.titulo = "Escreva um título para publicar.";
    if (!campos.bairro) erros.bairro = "Informe o bairro para publicar.";
  }
  return { campos, erros };
}

export async function atualizarImovel(id: string, _: EstadoImovel, d: FormData): Promise<EstadoImovel> {
  const { supabase } = await exigirUsuario();
  const { campos, erros } = lerCampos(d);
  if (Object.keys(erros).length) return { erros };

  const { data: atual } = await supabase
    .from("imoveis")
    .select("codigo, destaque, cep, logradouro, numero, bairro, cidade, uf, latitude, longitude, fotos(count)")
    .eq("id", id)
    .single();
  if (!atual) return { erro: "Imóvel não encontrado." };
  const totalFotos = (atual.fotos as unknown as { count: number }[])?.[0]?.count ?? 0;
  if ((campos.status === "publicado" || campos.status === "reservado") && totalFotos === 0) {
    return { erro: "Adicione pelo menos uma foto antes de publicar." };
  }
  if (campos.destaque && !atual.destaque && (await destaquesOcupados(supabase, id)) >= LIMITE_DESTAQUES) {
    return { erro: AVISO_LIMITE };
  }

  // Mapa: coordenadas digitadas à mão valem; senão, endereço novo (ou sem coordenadas) é localizado sozinho.
  const digitouCoordenadas = campos.latitude !== atual.latitude || campos.longitude !== atual.longitude;
  const enderecoMudou = (["logradouro", "numero", "cidade", "uf"] as const).some((k) => (campos[k] ?? "") !== (atual[k] ?? ""));
  let aviso: string | undefined;
  if (!digitouCoordenadas && campos.logradouro && (enderecoMudou || campos.latitude == null)) {
    const ponto = await localizar(campos);
    if (ponto) {
      campos.latitude = ponto.lat;
      campos.longitude = ponto.lng;
    } else {
      aviso = "Salvo. Não encontramos o endereço no mapa: o site mostra o bairro (dá para ajustar em “Ajuste fino”).";
    }
  }

  const { error } = await supabase
    .from("imoveis")
    .update({ ...campos, slug: slugImovel({ ...campos, codigo: atual.codigo }) })
    .eq("id", id);
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  atualizarSite();
  return { salvo: true, aviso, coordenadas: campos.latitude != null && campos.longitude != null ? [campos.latitude, campos.longitude] : null };
}

/** Campo CEP do editor: devolve rua, bairro, cidade e UF para preencher o formulário. */
export async function buscarCep(cep: string): Promise<{ endereco?: EnderecoCep; erro?: string }> {
  await exigirUsuario();
  if (soDigitosCep(cep).length !== 8) return { erro: "O CEP tem 8 números." };
  try {
    const endereco = await consultarCep(cep);
    return endereco ? { endereco } : { erro: "CEP não encontrado. Confira os números ou preencha o endereço à mão." };
  } catch (e) {
    console.error("[endereco] falha ao consultar o CEP:", e instanceof Error ? e.message : e);
    return { erro: "Não foi possível consultar o CEP agora. Preencha o endereço à mão." };
  }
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
  // Primeiro o imóvel, depois os arquivos: se a exclusão falhar, o anúncio continua com as fotos.
  const { error } = await supabase.from("imoveis").delete().eq("id", id);
  if (error) {
    console.error("Imóvel não excluído:", error.message);
    return { erro: "Não foi possível excluir o imóvel. Tente de novo." };
  }
  await apagarArquivos((fotos ?? []).map((f) => f.caminho));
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
    return { destino: `/painel/imoveis/${data.id}?novo=1` };
  }
}

/** Ações rápidas do card (painel): publicar, reservar, marcar vendido, voltar ao site. */
export async function alterarStatus(id: string, status: StatusImovel) {
  const { supabase } = await exigirUsuario();
  if (status === "publicado" || status === "reservado") {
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
  if (destaque && (await destaquesOcupados(supabase, id)) >= LIMITE_DESTAQUES) return { erro: AVISO_LIMITE };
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

/** Seleção em massa: apaga os arquivos do Storage e as linhas de várias fotos de uma vez. */
export async function apagarFotos(ids: string[]) {
  const { supabase } = await exigirUsuario();
  if (!ids.length) return { ok: true };
  const { data } = await supabase.from("fotos").select("caminho").in("id", ids);
  await apagarArquivos((data ?? []).map((f) => f.caminho));
  const { error } = await supabase.from("fotos").delete().in("id", ids);
  if (error) return { erro: "Não foi possível excluir as fotos." };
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
