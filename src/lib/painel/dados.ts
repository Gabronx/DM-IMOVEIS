import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { urlFoto } from "@/lib/supabase/config";

export type StatusImovel = "rascunho" | "publicado" | "reservado" | "vendido";

export const statusRotulo: Record<StatusImovel, string> = {
  rascunho: "Rascunho",
  publicado: "Publicado",
  reservado: "Reservado",
  vendido: "Vendido",
};

export type FotoPainel = { id: string; caminho: string; legenda: string | null; ordem: number; url: string };

export type ImovelPainel = {
  id: string;
  codigo: string;
  slug: string;
  status: StatusImovel;
  finalidade: "venda";
  tipo: string;
  titulo: string;
  descricao: string;
  preco: number | null;
  condominio: number | null;
  iptu: number | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  bairro: string;
  cidade: string;
  uf: string;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
  area_util: number | null;
  area_total: number | null;
  andar: string | null;
  face_solar: "norte" | "sul" | "leste" | "oeste" | null;
  aceita_permuta: boolean;
  exclusivo: boolean;
  comodidades: string[];
  latitude: number | null;
  longitude: number | null;
  destaque: boolean;
  ordem_destaque: number | null;
  atualizado_em: string;
  fotos: FotoPainel[];
};

export type Lead = {
  id: string;
  origem: "interesse-imovel" | "anuncie" | "contato" | "portal";
  nome: string;
  email: string;
  telefone: string;
  mensagem: string | null;
  imovel_codigo: string | null;
  extras: Record<string, string>;
  lido: boolean;
  criado_em: string;
};

const n = (v: unknown) => (v == null ? null : Number(v));

/**
 * Garante que há alguém logado (o proxy já protege, isto é a segunda barreira).
 * cache(): uma conferência por pedido. Sem isso cada consulta do painel (lista, contatos,
 * contador da barra, a própria ação) ia de novo ao Supabase Auth, e uma ação do card levava 3–4 s.
 */
export const exigirUsuario = cache(async () => {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/painel/entrar");
  return { supabase, user };
});

function normalizar(e: Record<string, unknown>): ImovelPainel {
  const fotos = ((e.fotos as Omit<FotoPainel, "url">[]) ?? [])
    .map((f) => ({ ...f, url: urlFoto(f.caminho) }))
    .sort((a, b) => a.ordem - b.ordem);
  return {
    ...(e as unknown as ImovelPainel),
    preco: n(e.preco),
    condominio: n(e.condominio),
    iptu: n(e.iptu),
    area_util: n(e.area_util),
    area_total: n(e.area_total),
    fotos,
  };
}

export async function listarImoveis() {
  const { supabase } = await exigirUsuario();
  const { data, error } = await supabase
    .from("imoveis")
    .select("*, fotos(id, caminho, legenda, ordem)")
    .order("atualizado_em", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalizar);
}

export async function obterImovel(id: string) {
  const { supabase } = await exigirUsuario();
  const { data, error } = await supabase.from("imoveis").select("*, fotos(id, caminho, legenda, ordem)").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? normalizar(data) : null;
}

export async function listarLeads() {
  const { supabase } = await exigirUsuario();
  const { data, error } = await supabase.from("leads").select("*").order("criado_em", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as Lead[];
}

export async function contarLeadsNaoLidos() {
  const { supabase } = await exigirUsuario();
  const { count } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("lido", false);
  return count ?? 0;
}
