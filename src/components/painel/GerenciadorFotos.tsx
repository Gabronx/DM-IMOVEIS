"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type DragEvent } from "react";
import { supabaseNavegador } from "@/lib/supabase/navegador";
import { BUCKET_FOTOS, urlFoto } from "@/lib/supabase/config";
import { fotosAlteradas } from "@/app/painel/acoes";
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
  // WebP quando o navegador suporta; senão JPEG
  let blob = await gerar("image/webp");
  let extensao = "webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await gerar("image/jpeg");
    extensao = "jpg";
  }
  if (!blob) throw new Error("Não foi possível processar a imagem.");
  return { blob, extensao, largura, altura };
}

type Envio = { nome: string; estado: "enviando" | "ok" | "erro"; erro?: string };

export default function GerenciadorFotos({ imovelId, fotosIniciais }: { imovelId: string; fotosIniciais: FotoPainel[] }) {
  const router = useRouter();
  const [fotos, setFotos] = useState(fotosIniciais);
  const [envios, setEnvios] = useState<Envio[]>([]);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [sobreArea, setSobreArea] = useState(false);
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
    const resultados = await Promise.all(
      lista.map((f, ordem) => supabase.from("fotos").update({ ordem }).eq("id", f.id)),
    );
    if (resultados.some((r) => r.error)) setAviso("Não foi possível salvar a nova ordem. Tente de novo.");
    concluir();
  }

  async function enviar(arquivos: FileList | File[]) {
    const lista = [...arquivos].filter((a) => a.type.startsWith("image/"));
    if (!lista.length) return;
    setAviso(null);
    setEnvios(lista.map((a) => ({ nome: a.name, estado: "enviando" })));
    let proximaOrdem = fotos.length ? Math.max(...fotos.map((f) => f.ordem)) + 1 : 0;
    const novas: FotoPainel[] = [];

    // Uma de cada vez: não sobrecarrega a conexão do celular e mantém a ordem escolhida
    for (const [n, arquivo] of lista.entries()) {
      try {
        const { blob, extensao, largura, altura } = await comprimir(arquivo);
        const caminho = `${imovelId}/${crypto.randomUUID()}.${extensao}`;
        const { error: erroEnvio } = await supabase.storage
          .from(BUCKET_FOTOS)
          .upload(caminho, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (erroEnvio) throw erroEnvio;
        const ordem = proximaOrdem++;
        const { data, error } = await supabase
          .from("fotos")
          .insert({ imovel_id: imovelId, caminho, ordem, largura, altura })
          .select("id, caminho, legenda, ordem")
          .single();
        if (error) throw error;
        novas.push({ ...data, url: urlFoto(data.caminho) });
        setEnvios((v) => v.map((e, i) => (i === n ? { ...e, estado: "ok" } : e)));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "erro desconhecido";
        setEnvios((v) => v.map((x, i) => (i === n ? { ...x, estado: "erro", erro: msg } : x)));
      }
    }
    setFotos((f) => [...f, ...novas]);
    concluir();
    setTimeout(() => setEnvios((v) => v.filter((e) => e.estado === "erro")), 2500);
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
    if (!confirm("Apagar esta foto? Não dá para desfazer.")) return;
    setFotos((v) => v.filter((f) => f.id !== foto.id));
    await supabase.storage.from(BUCKET_FOTOS).remove([foto.caminho]);
    await supabase.from("fotos").delete().eq("id", foto.id);
    concluir();
  }

  function mover(de: number, para: number) {
    if (para < 0 || para >= fotos.length || de === para) return;
    const lista = [...fotos];
    const [item] = lista.splice(de, 1);
    lista.splice(para, 0, item);
    salvarOrdem(lista);
  }

  const aoSoltarArquivos = (e: DragEvent) => {
    e.preventDefault();
    setSobreArea(false);
    if (arrastando === null && e.dataTransfer.files.length) enviar(e.dataTransfer.files);
  };

  const enviando = envios.some((e) => e.estado === "enviando");

  return (
    <section aria-labelledby="titulo-fotos" className="rounded-[12px] border border-line bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="titulo-fotos" className="font-serif text-[1.375rem]">
            Fotos ({fotos.length})
          </h2>
          <p className="text-[0.8125rem] text-graphite">
            A primeira é a capa. Arraste para reordenar (ou use as setas). As fotos são reduzidas automaticamente.
          </p>
        </div>
        <button
          type="button"
          onClick={() => entrada.current?.click()}
          disabled={enviando}
          className="rounded-full bg-ink px-5 py-2.5 text-[0.875rem] font-medium text-white transition-colors hover:bg-gold disabled:opacity-60"
        >
          + Adicionar fotos
        </button>
        <input
          ref={entrada}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) enviar(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (arrastando === null) setSobreArea(true);
        }}
        onDragLeave={() => setSobreArea(false)}
        onDrop={aoSoltarArquivos}
        className={`mt-5 rounded-[10px] border-2 border-dashed p-3 transition-colors ${sobreArea ? "border-gold bg-gold-soft/50" : "border-transparent"}`}
      >
        {fotos.length === 0 ? (
          <button
            type="button"
            onClick={() => entrada.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-[8px] border border-dashed border-line py-14 text-graphite hover:border-ink"
          >
            <span className="text-[1rem] text-ink">Arraste as fotos para cá</span>
            <span className="text-[0.8125rem]">ou clique para escolher (pode selecionar várias de uma vez)</span>
          </button>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {fotos.map((f, i) => (
              <li
                key={f.id}
                draggable
                onDragStart={() => setArrastando(i)}
                onDragEnd={() => setArrastando(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (arrastando !== null) mover(arrastando, i);
                  setArrastando(null);
                }}
                className={`group overflow-hidden rounded-[8px] border bg-white transition-opacity ${
                  arrastando === i ? "opacity-40" : ""
                } ${i === 0 ? "border-gold" : "border-line"}`}
              >
                <div className="relative aspect-[4/3] cursor-grab bg-mist active:cursor-grabbing">
                  <Image src={f.url} alt={f.legenda || `Foto ${i + 1}`} fill sizes="(min-width: 1024px) 260px, 45vw" className="object-cover" />
                  {i === 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-[0.6875rem] font-semibold text-white">Capa</span>
                  )}
                  <button
                    type="button"
                    onClick={() => apagar(f)}
                    aria-label={`Apagar foto ${i + 1}`}
                    className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/55 text-white hover:bg-red-600"
                  >
                    ✕
                  </button>
                </div>
                <div className="space-y-2 p-2">
                  <input
                    defaultValue={f.legenda ?? ""}
                    onBlur={(e) => legendar(f.id, e.target.value.trim())}
                    placeholder="Legenda (ex.: Sala de estar)"
                    aria-label={`Legenda da foto ${i + 1}`}
                    className="w-full rounded-[6px] border border-line px-2 py-1.5 text-[0.8125rem] outline-none focus:border-ink"
                  />
                  <div className="flex items-center justify-between gap-1 text-[0.8125rem]">
                    <button type="button" onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label="Mover para a esquerda" className="rounded-full px-2 py-1 hover:bg-mist disabled:opacity-30">
                      ←
                    </button>
                    {i !== 0 && (
                      <button type="button" onClick={() => mover(i, 0)} className="rounded-full px-2 py-1 text-gold-deep hover:bg-gold-soft">
                        Tornar capa
                      </button>
                    )}
                    <button type="button" onClick={() => mover(i, i + 1)} disabled={i === fotos.length - 1} aria-label="Mover para a direita" className="rounded-full px-2 py-1 hover:bg-mist disabled:opacity-30">
                      →
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {(envios.length > 0 || aviso) && (
        <div role="status" aria-live="polite" className="mt-4 space-y-1 text-[0.8125rem]">
          {aviso && <p className="text-red-700">{aviso}</p>}
          {envios.map((e, i) => (
            <p key={`${e.nome}-${i}`} className={e.estado === "erro" ? "text-red-700" : e.estado === "ok" ? "text-emerald-700" : "text-graphite"}>
              {e.estado === "enviando" ? "Enviando" : e.estado === "ok" ? "Enviada" : "Falhou"}: {e.nome}
              {e.erro ? ` (${e.erro})` : ""}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
