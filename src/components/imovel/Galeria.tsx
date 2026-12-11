"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { pausarRolagem, rolagemSuaveEm } from "@/components/motion/SmoothScroll";
import Compartilhar from "@/components/imovel/Compartilhar";
import { IconFechar } from "@/components/ui/Icons";

type Props = {
  fotos: string[];
  /** Legendas por foto (cadastradas no painel), ex.: "Sala de estar com lareira". */
  legendas?: (string | null)[];
  /** Ex.: "Sobrado no Portão, Curitiba" — usado nos textos alternativos. */
  descricao: string;
  /** Preço já formatado, mostrado no topo da lista de fotos. */
  preco: string;
  /** Card de contato ao lado da lista de fotos (só no computador). */
  contato?: ReactNode;
  /** Título e endereço do imóvel, para o botão de compartilhar da lista de fotos. */
  compartilhar?: { titulo: string; url: string };
};

/** Fim do link que abre a página do imóvel já na lista com todas as fotos. */
const ANCORA_FOTOS = "#fotos";

const Seta = ({ dir }: { dir: "esq" | "dir" }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
    <path d={dir === "esq" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
  </svg>
);

/**
 * Galeria do imóvel, em três níveis:
 * 1. na página: mosaico no desktop e carrossel com deslize no celular;
 * 2. ao clicar: lista com todas as fotos, uma embaixo da outra (ListaFotos), com o card de
 *    contato ao lado no computador (no celular, só as fotos);
 * 3. ao clicar em uma foto da lista: tela cheia com teclado (← → Esc) e gesto de arrastar.
 *
 * Cada nível aberto entra no histórico do navegador: o "voltar" do celular fecha a foto ou a
 * lista, em vez de sair da página do imóvel.
 */
export default function Galeria({ fotos, legendas = [], descricao, preco, contato, compartilhar }: Props) {
  /** Foto em que a lista abre (null = lista fechada). */
  const [lista, setLista] = useState<number | null>(null);
  const [aberta, setAberta] = useState<number | null>(null);
  const voltando = useRef(false);
  const [atualMovel, setAtualMovel] = useState(0);
  const trilho = useRef<HTMLDivElement>(null);
  const total = fotos.length;
  const alt = (i: number) =>
    legendas[i] ? `${legendas[i]} — ${descricao}` : `${descricao} — foto ${i + 1} de ${total}`;

  const abrirLista = (i: number) => {
    window.history.pushState(null, "");
    setLista(i);
  };
  const abrirFoto = (i: number) => {
    window.history.pushState(null, "");
    setAberta(i);
  };
  // Link compartilhado da lista (…#fotos): abre a página já nela. O "voltar" leva para o imóvel, não para fora do site.
  useEffect(() => {
    if (window.location.hash !== ANCORA_FOTOS || !total) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    window.history.pushState(null, "");
    setLista(0); // eslint-disable-line react-hooks/set-state-in-effect -- só lê o endereço uma vez, ao abrir
  }, [total]);

  // Fechar = voltar no histórico; quem fecha de fato é o "popstate" abaixo.
  const fechar = useCallback(() => {
    if (voltando.current) return; // dois toques rápidos não podem sair da página
    voltando.current = true;
    window.history.back();
  }, []);
  useEffect(() => {
    if (lista === null) return;
    const aoVoltar = () => {
      voltando.current = false;
      if (aberta !== null) setAberta(null);
      else setLista(null);
    };
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, [lista, aberta]);
  const ir = useCallback(
    (passo: number) => setAberta((a) => (a === null ? a : (a + passo + total) % total)),
    [total],
  );

  // Contador do carrossel do celular
  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const aoRolar = () => setAtualMovel(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", aoRolar, { passive: true });
    return () => el.removeEventListener("scroll", aoRolar);
  }, []);

  return (
    <>
      {/* Celular: carrossel com deslize */}
      <div className="relative -mx-4 md:hidden">
        <div
          ref={trilho}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Fotos do imóvel"
          role="region"
        >
          {fotos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => abrirLista(i)}
              className="relative aspect-[4/3] w-full shrink-0 snap-center bg-mist"
              aria-label={`Ver foto ${i + 1} de ${total}`}
            >
              <Image
                src={src}
                alt={alt(i)}
                fill
                sizes="100vw"
                {...(i === 0 ? { loading: "eager", fetchPriority: "high" } : {})}
                className="object-cover"
              />
            </button>
          ))}
        </div>
        <span className="pointer-events-none absolute bottom-3 right-4 rounded-full bg-ink/75 px-3 py-1 text-[0.75rem] text-white backdrop-blur-sm">
          {atualMovel + 1} / {total}
        </span>
      </div>

      {/* Desktop: mosaico */}
      <div className="hidden h-[min(68vh,640px)] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[6px] md:grid">
        {fotos.slice(0, 5).map((src, i) => {
          // A última foto do mosaico leva o total de fotos (como nos portais) e abre a lista do início
          const ultima = i === Math.min(total, 5) - 1 && total > 1;
          return (
            <button
              key={src}
              type="button"
              onClick={() => abrirLista(ultima ? 0 : i)}
              className={`group relative overflow-hidden bg-mist ${i === 0 ? "col-span-2 row-span-2" : ""}`}
              aria-label={ultima ? `Ver as ${total} fotos` : `Ver foto ${i + 1} de ${total}`}
            >
              <Image
                src={src}
                alt={alt(i)}
                fill
                sizes={i === 0 ? "50vw" : "25vw"}
                // Mosaico só aparece no desktop: "lazy" evita baixar estas fotos no celular (onde ficam ocultas)
                {...(i === 0 ? { fetchPriority: "high" } : {})}
                className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.04]"
              />
              <span
                className={`absolute inset-0 transition-colors duration-500 ${ultima ? "bg-ink/25 group-hover:bg-ink/35" : "bg-ink/0 group-hover:bg-ink/10"}`}
                aria-hidden
              />
              {ultima && (
                <span
                  className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-[0.875rem] font-medium text-ink shadow-[0_8px_24px_-12px_rgba(3,3,26,0.5)] transition-transform duration-500 ease-[var(--ease-soft)] group-hover:scale-105"
                  aria-hidden
                >
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                  </svg>
                  {total} fotos
                </span>
              )}
            </button>
          );
        })}
      </div>

      {lista !== null && (
        <ListaFotos
          fotos={fotos}
          inicial={lista}
          ampliada={aberta}
          alt={alt}
          descricao={descricao}
          preco={preco}
          contato={contato}
          compartilhar={compartilhar && { ...compartilhar, url: compartilhar.url + ANCORA_FOTOS }}
          onFechar={fechar}
          onAmpliar={abrirFoto}
        />
      )}
      {aberta !== null && (
        <TelaCheia fotos={fotos} indice={aberta} alt={alt} onFechar={fechar} onIr={ir} onSelecionar={setAberta} />
      )}
    </>
  );
}

/**
 * Todas as fotos em uma coluna: uma grande, duas menores lado a lado, e repete. No celular, uma por linha.
 * No computador, o card de contato fica fixo ao lado das fotos.
 */
function ListaFotos({
  fotos,
  inicial,
  ampliada,
  alt,
  descricao,
  preco,
  contato,
  compartilhar,
  onFechar,
  onAmpliar,
}: {
  fotos: string[];
  inicial: number;
  /** Foto aberta em tela cheia por cima da lista. */
  ampliada: number | null;
  alt: (i: number) => string;
  descricao: string;
  preco: string;
  contato?: ReactNode;
  compartilhar?: { titulo: string; url: string };
  onFechar: () => void;
  onAmpliar: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ultima = useRef<number | null>(null);
  const total = fotos.length;
  const foto = (i: number) => ref.current?.querySelector<HTMLElement>(`[data-foto="${i}"]`);
  // A última foto, se ficar sozinha na linha de duas, ocupa a linha inteira
  const grande = (i: number) => i % 3 === 0 || (i % 3 === 1 && i === total - 1);

  // A lista rola sozinha (por cima da página): ganha a mesma rolagem suave do site
  useEffect(() => (ref.current ? rolagemSuaveEm(ref.current) : undefined), []);

  // Abre já na foto clicada e devolve o foco para ela ao fechar
  useEffect(() => {
    pausarRolagem(true);
    const anterior = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    if (inicial > 0) foto(inicial)?.scrollIntoView({ block: "start" });
    return () => {
      pausarRolagem(false);
      anterior?.focus({ preventScroll: true });
    };
  }, [inicial]);

  useEffect(() => {
    if (ampliada !== null) {
      ultima.current = ampliada;
      return;
    }
    // Ao sair da tela cheia, a lista mostra a última foto vista
    if (ultima.current !== null) {
      const alvo = foto(ultima.current);
      alvo?.focus({ preventScroll: true });
      alvo?.scrollIntoView({ block: "nearest" });
      ultima.current = null;
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
      if (e.key !== "Tab" || !ref.current) return;
      // Mantém o Tab dentro da lista
      const itens = ref.current.querySelectorAll<HTMLElement>("button, a[href], input, textarea, select");
      const ponta = e.shiftKey ? itens[0] : itens[itens.length - 1];
      if (document.activeElement === ponta || (e.shiftKey && document.activeElement === ref.current)) {
        e.preventDefault();
        (e.shiftKey ? itens[itens.length - 1] : itens[0]).focus();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ampliada, onFechar]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`Fotos do imóvel: ${descricao}`}
      tabIndex={-1}
      inert={ampliada !== null}
      data-lenis-prevent
      className="fixed inset-0 z-[65] overflow-y-auto overscroll-contain bg-paper outline-none animate-[aparecer_0.35s_var(--ease-soft)]"
    >
      <div className="sticky top-0 z-10 border-b border-line bg-paper/95 backdrop-blur-md">
        <div className="container-page flex items-center gap-3 py-3">
          <button
            type="button"
            onClick={onFechar}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-ink/20 bg-white transition-colors hover:border-ink"
          >
            <Seta dir="esq" />
            <span className="sr-only">Voltar para o imóvel</span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[1.0625rem] font-medium leading-tight">{preco}</p>
            <p className="truncate text-[0.8125rem] text-graphite">
              {total} {total === 1 ? "foto" : "fotos"} · {descricao}
            </p>
          </div>
          {compartilhar && (
            <div className="shrink-0">
              <Compartilhar titulo={compartilhar.titulo} url={compartilhar.url} compacto />
            </div>
          )}
        </div>
      </div>

      <div className="container-page max-md:px-0 lg:grid lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-10 xl:grid-cols-[1fr_24rem] xl:gap-14">
        <div className="grid gap-2 pb-10 md:grid-cols-2 md:pt-6">
          {fotos.map((src, i) => (
            <button
              key={src}
              type="button"
              data-foto={i}
              onClick={() => onAmpliar(i)}
              className={`group relative scroll-mt-20 overflow-hidden bg-mist md:rounded-[6px] ${
                grande(i) ? "aspect-[4/3] md:col-span-2 md:aspect-[3/2]" : "aspect-[4/3]"
              }`}
              aria-label={`Ampliar foto ${i + 1} de ${total}`}
            >
              <Image
                src={src}
                alt={alt(i)}
                fill
                sizes={grande(i) ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"}
                className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.02]"
              />
            </button>
          ))}
        </div>
        {contato && <aside className="sticky top-[4.75rem] hidden py-4 lg:block">{contato}</aside>}
      </div>
    </div>
  );
}

function TelaCheia({
  fotos,
  indice,
  alt,
  onFechar,
  onIr,
  onSelecionar,
}: {
  fotos: string[];
  indice: number;
  alt: (i: number) => string;
  onFechar: () => void;
  onIr: (passo: number) => void;
  onSelecionar: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const miniaturas = useRef<HTMLDivElement>(null);
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const [arraste, setArraste] = useState(0);
  const total = fotos.length;

  useEffect(() => {
    // A rolagem da página já está pausada pela lista, que também recebe o foco de volta
    ref.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
      if (e.key === "ArrowRight") onIr(1);
      if (e.key === "ArrowLeft") onIr(-1);
    };
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
    };
  }, [onFechar, onIr]);

  // Mantém a miniatura atual visível
  useEffect(() => {
    miniaturas.current
      ?.querySelector<HTMLElement>(`[data-i="${indice}"]`)
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [indice]);

  // Gesto de arrastar (toque ou mouse)
  const aoIniciar = (e: React.PointerEvent) => {
    inicio.current = { x: e.clientX, y: e.clientY };
  };
  const aoMover = (e: React.PointerEvent) => {
    if (!inicio.current) return;
    setArraste(e.clientX - inicio.current.x);
  };
  const aoSoltar = (e: React.PointerEvent) => {
    if (!inicio.current) return;
    const dx = e.clientX - inicio.current.x;
    const dy = e.clientY - inicio.current.y;
    inicio.current = null;
    setArraste(0);
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) onIr(dx < 0 ? 1 : -1);
    else if (dy > 120) onFechar(); // arrastar para baixo fecha
  };

  const vizinhos = [(indice + 1) % total, (indice - 1 + total) % total];

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Galeria de fotos em tela cheia"
      tabIndex={-1}
      data-lenis-prevent
      className="fixed inset-0 z-[70] flex flex-col bg-black/25 text-white backdrop-blur-2xl backdrop-saturate-150 outline-none animate-[aparecer_0.35s_var(--ease-soft)]"
    >
      <div className="flex items-center justify-between px-4 py-3 md:px-8 md:py-5">
        <p className="rounded-full bg-black/45 px-3 py-1 text-[0.875rem] tabular-nums text-white" aria-live="polite">
          {indice + 1} / {total}
        </p>
        <button
          type="button"
          onClick={onFechar}
          className="-mr-1 flex size-11 items-center justify-center rounded-full bg-black/45 transition-colors hover:bg-black/65"
        >
          <IconFechar className="size-6" />
          <span className="sr-only">Fechar galeria</span>
        </button>
      </div>

      <div
        className="relative flex-1 touch-pan-y select-none"
        onPointerDown={aoIniciar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={() => {
          inicio.current = null;
          setArraste(0);
        }}
      >
        <div
          className="absolute inset-0 md:inset-x-24"
          style={{
            transform: `translate3d(${arraste}px,0,0)`,
            transition: arraste ? "none" : "transform 0.4s var(--ease-soft)",
          }}
        >
          <Image
            key={fotos[indice]}
            src={fotos[indice]}
            alt={alt(indice)}
            fill
            sizes="100vw"
            className="object-contain animate-[aparecer_0.4s_var(--ease-soft)]"
            draggable={false}
            loading="eager"
          />
        </div>
        {/* Pré-carrega as vizinhas para a troca ser instantânea */}
        <div className="hidden" aria-hidden>
          {vizinhos.map((v) => (
            <Image key={v} src={fotos[v]} alt="" width={1024} height={768} sizes="100vw" />
          ))}
        </div>

        <button
          type="button"
          onClick={() => onIr(-1)}
          className="absolute left-3 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 backdrop-blur transition-colors hover:bg-black/65 md:flex"
        >
          <Seta dir="esq" />
          <span className="sr-only">Foto anterior</span>
        </button>
        <button
          type="button"
          onClick={() => onIr(1)}
          className="absolute right-3 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 backdrop-blur transition-colors hover:bg-black/65 md:flex"
        >
          <Seta dir="dir" />
          <span className="sr-only">Próxima foto</span>
        </button>
      </div>

      <div
        ref={miniaturas}
        className="flex gap-2 overflow-x-auto px-4 py-4 [scrollbar-width:none] md:justify-center-safe md:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {fotos.map((src, i) => (
          <button
            key={src}
            type="button"
            data-i={i}
            onClick={() => onSelecionar(i)}
            aria-label={`Ver foto ${i + 1}`}
            aria-current={i === indice}
            className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-[3px] transition-opacity duration-300 ${
              i === indice ? "opacity-100 ring-2 ring-white" : "opacity-45 hover:opacity-80"
            }`}
          >
            <Image src={src} alt="" fill sizes="80px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
