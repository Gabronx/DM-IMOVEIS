"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type DragEvent } from "react";
import { supabaseNavegador } from "@/lib/supabase/navegador";
import { BUCKET_FOTOS, urlFoto } from "@/lib/supabase/config";
import { apagarFoto, fotosAlteradas } from "@/app/painel/acoes";
import type { FotoPainel } from "@/lib/painel/dados";

/** Lado maior das fotos guardadas: nítido em tela cheia e leve (foto de celular de 6 MB vira ~400 KB). */
const LADO_MAXIMO = 2400;

/** Reduz e comprime a foto no próprio navegador antes de enviar. */
async function comprimir(arquivo: File) {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();
  const gerar = (tipo: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.85));
  let blob = await gerar("image/webp");
  let extensao = "webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await gerar("image/jpeg");
    extensao = "jpg";
  }
  if (!blob) throw new Error("Não foi possível processar a imagem.");
  return { blob, extensao, largura, altura };
}

const IconeFoto = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" />
  </svg>
);

/**
 * Fotos do imóvel no editor: em cima, o mosaico exatamente como aparece no site;
 * embaixo, as miniaturas para organizar (ordem, capa, legenda, excluir).
 * As fotos vão direto do navegador para o Storage, já reduzidas.
 */
export default function GerenciadorFotos({ imovelId, fotosIniciais }: { imovelId: string; fotosIniciais: FotoPainel[] }) {
  const router = useRouter();
  const [fotos, setFotos] = useState(fotosIniciais);
  const [progresso, setProgresso] = useState<{ feitas: number; total: number; falhas: string[] } | null>(null);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [soltarArquivos, setSoltarArquivos] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);
  const supabase = supabaseNavegador();

  const concluir = () =>
    iniciar(async () => {
      await fotosAlteradas();
      router.refresh();
    });

  async function salvarOrdem(lista: FotoPainel[]) {
    setFotos(lista.map((f, ordem) => ({ ...f, ordem })));
    const r = await Promise.all(lista.map((f, ordem) => supabase.from("fotos").update({ ordem }).eq("id", f.id)));
    if (r.some((x) => x.error)) setAviso("Não foi possível salvar a nova ordem. Tente de novo.");
    concluir();
  }

  async function enviar(arquivos: FileList | File[]) {
    const lista = [...arquivos].filter((a) => a.type.startsWith("image/"));
    if (!lista.length) return;
    setAviso(null);
    setProgresso({ feitas: 0, total: lista.length, falhas: [] });
    let ordem = fotos.length ? Math.max(...fotos.map((f) => f.ordem)) + 1 : 0;

    // Uma de cada vez: não sobrecarrega a conexão do celular e mantém a ordem escolhida
    for (const arquivo of lista) {
      try {
        const { blob, extensao, largura, altura } = await comprimir(arquivo);
        const caminho = `${imovelId}/${crypto.randomUUID()}.${extensao}`;
        const { error: e1 } = await supabase.storage
          .from(BUCKET_FOTOS)
          .upload(caminho, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (e1) throw e1;
        const { data, error: e2 } = await supabase
          .from("fotos")
          .insert({ imovel_id: imovelId, caminho, ordem: ordem++, largura, altura })
          .select("id, caminho, legenda, ordem")
          .single();
        if (e2) throw e2;
        setFotos((v) => [...v, { ...data, url: urlFoto(data.caminho) }]);
        setProgresso((p) => p && { ...p, feitas: p.feitas + 1 });
      } catch {
        setProgresso((p) => p && { ...p, feitas: p.feitas + 1, falhas: [...p.falhas, arquivo.name] });
      }
    }
    concluir();
    setTimeout(() => setProgresso((p) => (p && p.falhas.length ? p : null)), 2500);
  }

  async function legendar(id: string, legenda: string) {
    const atual = fotos.find((f) => f.id === id);
    if (!atual || (atual.legenda ?? "") === legenda) return;
    setFotos((v) => v.map((f) => (f.id === id ? { ...f, legenda } : f)));
    const { error } = await supabase.from("fotos").update({ legenda: legenda || null }).eq("id", id);
    if (error) setAviso("Não foi possível salvar a legenda.");
    concluir();
  }

  async function apagar(foto: FotoPainel) {
    if (!confirm("Excluir esta foto? Não dá para desfazer.")) return;
    setFotos((v) => v.filter((f) => f.id !== foto.id));
    // No servidor: a sessão do navegador não consegue apagar o arquivo do Storage (ver apagarFoto)
    const r = await apagarFoto(foto.id);
    if (r.erro) setAviso(r.erro);
    router.refresh();
  }

  function mover(de: number, para: number) {
    if (para < 0 || para >= fotos.length || de === para) return;
    const lista = [...fotos];
    const [item] = lista.splice(de, 1);
    lista.splice(para, 0, item);
    salvarOrdem(lista);
  }

  const escolher = () => entrada.current?.click();
  const enviando = progresso !== null && progresso.feitas < progresso.total;

  const eventosSoltar = {
    onDragOver: (e: DragEvent) => {
      if (arrastando !== null || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      setSoltarArquivos(true);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarArquivos(false);
    },
    onDrop: (e: DragEvent) => {
      if (arrastando !== null) return;
      e.preventDefault();
      setSoltarArquivos(false);
      if (e.dataTransfer.files.length) enviar(e.dataTransfer.files);
    },
  };

  return (
    <section aria-labelledby="titulo-fotos" className="relative" {...eventosSoltar}>
      <h2 id="titulo-fotos" className="sr-only">
        Fotos do imóvel
      </h2>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          if (e.target.files) enviar(e.target.files);
          e.target.value = "";
        }}
      />

      {fotos.length === 0 ? (
        /* ---------- Sem fotos: área grande de envio, no lugar do mosaico ---------- */
        <button
          type="button"
          onClick={escolher}
          className="group flex h-[min(56vh,520px)] w-full flex-col items-center justify-center gap-4 rounded-[16px] bg-white text-center transition-colors duration-500 hover:bg-gold-soft/40"
        >
          <span className="circulo-dourado flex size-16 items-center justify-center rounded-full bg-ink text-white">
            <IconeFoto className="size-7" />
          </span>
          <span className="font-serif text-[1.375rem] leading-tight md:text-[1.875rem]">Arraste as fotos do imóvel para cá</span>
          <span className="max-w-[44ch] text-[0.9375rem] text-graphite">
            ou clique para escolher (pode selecionar várias de uma vez, inclusive pelo celular). A primeira será a capa.
          </span>
        </button>
      ) : (
        <>
          {/* ---------- Mosaico, igual ao site ---------- */}
          <div className="grid h-[min(62vh,600px)] grid-cols-2 grid-rows-3 gap-2 overflow-hidden rounded-[16px] md:grid-cols-4 md:grid-rows-2">
            {Array.from({ length: 5 }, (_, i) => {
              const f = fotos[i];
              const classe = `${i === 0 ? "col-span-2 row-span-2" : ""} ${i > 2 ? "hidden md:block" : ""}`;
              if (!f) {
                return (
                  <button
                    key={`vazio-${i}`}
                    type="button"
                    onClick={escolher}
                    className={`flex flex-col items-center justify-center gap-2 bg-white text-graphite transition-colors duration-500 hover:bg-gold-soft/50 hover:text-ink ${classe}`}
                  >
                    <span className="text-[1.5rem] leading-none">+</span>
                    <span className="text-[0.8125rem]">Adicionar foto</span>
                  </button>
                );
              }
              return (
                <div key={f.id} className={`group/foto relative overflow-hidden bg-mist ${classe}`}>
                  <Image
                    src={f.url}
                    alt={f.legenda || ""}
                    fill
                    sizes={i === 0 ? "50vw" : "25vw"}
                    className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover/foto:scale-[1.045]"
                  />
                  {i === 0 && (
                    <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-white">
                      Capa
                    </span>
                  )}
                  {i === 4 && fotos.length > 5 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-ink/45 font-serif text-[1.375rem] text-white">
                      +{fotos.length - 5}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* ---------- Organizar ---------- */}
          <div className="mt-3 rounded-[16px] bg-white p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.875rem]">
                <span className="font-medium">{fotos.length} {fotos.length === 1 ? "foto" : "fotos"}</span>
                <span className="text-graphite"> · arraste para mudar a ordem · a primeira é a capa</span>
              </p>
              <button
                type="button"
                onClick={escolher}
                disabled={enviando}
                className="rounded-full bg-ink px-5 py-2.5 text-[0.875rem] font-medium text-white transition-colors hover:bg-gold disabled:opacity-60"
              >
                + Adicionar fotos
              </button>
            </div>

            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8">
              {fotos.map((f, i) => (
                <li
                  key={f.id}
                  draggable
                  onDragStart={(e) => {
                    setArrastando(i);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => setArrastando(null)}
                  onDragOver={(e) => arrastando !== null && e.preventDefault()}
                  onDrop={(e) => {
                    if (arrastando === null) return;
                    e.preventDefault();
                    e.stopPropagation();
                    mover(arrastando, i);
                    setArrastando(null);
                  }}
                  className={`group transition-opacity ${arrastando === i ? "opacity-30" : ""}`}
                >
                  <div
                    className={`relative aspect-[4/3] cursor-grab overflow-hidden rounded-[10px] bg-mist active:cursor-grabbing`}
                  >
                    <Image src={f.url} alt={f.legenda || `Foto ${i + 1}`} fill sizes="140px" className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.06]" draggable={false} />
                    <span className={`absolute left-1.5 top-1.5 rounded-full px-1.5 text-[0.6875rem] font-medium tabular-nums ${i === 0 ? "bg-gold text-white" : "bg-paper/90"}`}>
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => apagar(f)}
                      aria-label={`Excluir foto ${i + 1}`}
                      className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-black/55 text-[0.75rem] text-white transition-colors hover:bg-red-600 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      ✕
                    </button>
                    <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => mover(i, i - 1)}
                        disabled={i === 0}
                        aria-label={`Mover foto ${i + 1} para antes`}
                        className="flex size-7 items-center justify-center rounded-full bg-paper/90 text-[0.8125rem] disabled:invisible"
                      >
                        ←
                      </button>
                      {i !== 0 && (
                        <button
                          type="button"
                          onClick={() => mover(i, 0)}
                          className="rounded-full bg-gold px-2 text-[0.6875rem] font-medium text-white"
                        >
                          Capa
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => mover(i, i + 1)}
                        disabled={i === fotos.length - 1}
                        aria-label={`Mover foto ${i + 1} para depois`}
                        className="flex size-7 items-center justify-center rounded-full bg-paper/90 text-[0.8125rem] disabled:invisible"
                      >
                        →
                      </button>
                    </div>
                  </div>
                  <input
                    defaultValue={f.legenda ?? ""}
                    onBlur={(e) => legendar(f.id, e.target.value.trim())}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
                    placeholder="Legenda"
                    aria-label={`Legenda da foto ${i + 1}`}
                    className="mt-1.5 w-full rounded-[6px] bg-transparent px-1.5 py-1 text-[0.75rem] text-graphite outline-none transition-colors placeholder:text-graphite/50 hover:bg-mist focus:bg-gold-soft/50 focus:text-ink"
                  />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Arrastando arquivos sobre a área */}
      {soltarArquivos && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-[16px] bg-gold-soft/90 backdrop-blur-sm font-serif text-[1.625rem] text-ink">
          Solte para enviar as fotos
        </div>
      )}

      {/* Progresso do envio */}
      {(progresso || aviso) && (
        <div role="status" aria-live="polite" className="mt-3 text-[0.875rem]">
          {progresso && (
            <div className="flex items-center gap-3">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-gold transition-[width] duration-500"
                  style={{ width: `${(progresso.feitas / progresso.total) * 100}%` }}
                />
              </div>
              <span className="shrink-0 text-graphite">
                {enviando ? `Enviando ${progresso.feitas + 1} de ${progresso.total}…` : `${progresso.total - progresso.falhas.length} enviada(s)`}
              </span>
            </div>
          )}
          {progresso && progresso.falhas.length > 0 && (
            <p className="mt-1 text-red-700">Não foi possível enviar: {progresso.falhas.join(", ")}.</p>
          )}
          {aviso && <p className="mt-1 text-red-700">{aviso}</p>}
        </div>
      )}
    </section>
  );
}
