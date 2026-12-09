"use client";

import Image from "next/image";
import Link from "next/link";
import type { ImovelPainel, StatusImovel } from "@/lib/painel/dados";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export const statusInfo: Record<StatusImovel, { rotulo: string; ponto: string; noSite: boolean }> = {
  publicado: { rotulo: "No site", ponto: "bg-emerald-500", noSite: true },
  rascunho: { rotulo: "Rascunho", ponto: "bg-amber-500", noSite: false },
  reservado: { rotulo: "Reservado", ponto: "bg-gold", noSite: true },
  vendido: { rotulo: "Vendido", ponto: "bg-graphite", noSite: false },
};

/** Aparece com o mouse em cima, com o foco do teclado ou enquanto salva. */
const revelar =
  "transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.8,0,0.8,0.3)] pointer-fine:translate-y-3 pointer-fine:opacity-0 " +
  "pointer-fine:group-[:is(:hover,:has(:focus-visible),[aria-busy=true])]:duration-500 pointer-fine:group-[:is(:hover,:has(:focus-visible),[aria-busy=true])]:ease-[var(--ease-soft)] " +
  "pointer-fine:group-[:is(:hover,:has(:focus-visible),[aria-busy=true])]:translate-y-0 pointer-fine:group-[:is(:hover,:has(:focus-visible),[aria-busy=true])]:opacity-100";

export type AcaoCard = { tipo: "status"; status: StatusImovel } | { tipo: "destaque"; valor: boolean };

/**
 * Card do imóvel no painel: mesmo desenho do card do site, com as ações rápidas
 * reveladas ao passar o mouse (ou ao focar com o teclado). Em telas de toque, ficam sempre visíveis.
 */
export default function CardPainel({
  imovel: i,
  ocupado,
  onAcao,
}: {
  imovel: ImovelPainel;
  ocupado: boolean;
  onAcao: (acao: AcaoCard) => void;
}) {
  const info = statusInfo[i.status];
  const capa = i.fotos[0];
  /** Próximo passo do negócio: Publicar → Reservar → Marcar vendido → Voltar ao site. */
  const proximo: { status: StatusImovel; rotulo: string } = {
    rascunho: { status: "publicado" as const, rotulo: "Publicar" },
    publicado: { status: "reservado" as const, rotulo: "Reservar" },
    reservado: { status: "vendido" as const, rotulo: "Marcar vendido" },
    vendido: { status: "publicado" as const, rotulo: "Voltar ao site" },
  }[i.status];
  const editar = `/painel/imoveis/${i.id}`;

  return (
    <article className="group relative" aria-busy={ocupado}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-mist">
        {capa ? (
          <Image
            src={capa.url}
            alt=""
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
            className={`object-cover transition-[scale,filter,opacity] duration-[1200ms] ease-[var(--ease-soft)] pointer-fine:group-hover:scale-[1.045] ${
              info.noSite ? "" : "opacity-75 grayscale-[0.6]"
            }`}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-graphite">
            <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" />
            </svg>
            <span className="text-[0.75rem]">Sem fotos ainda</span>
          </div>
        )}

        {/* Situação */}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-paper/92 px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-ink backdrop-blur-sm">
          <span className={`size-1.5 rounded-full ${info.ponto}`} aria-hidden />
          {info.rotulo}
        </span>
        {i.destaque && (
          <span
            className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-gold text-[0.8125rem] text-white"
            title="Destaque na página inicial"
          >
            ★<span className="sr-only">Destaque na página inicial</span>
          </span>
        )}

        {/* Ações rápidas. A saída é a entrada ao contrário (curva espelhada): desce e some de uma vez,
            sem o final arrastado. Sem backdrop-blur nos botões: ele liga e desliga de repente durante o esmaecer. */}
        <div className={`absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 bg-[linear-gradient(to_top,rgba(10,9,7,0.78),rgba(10,9,7,0.35)_70%,transparent)] p-3 pt-12 ${revelar}`}>
          <Link
            href={editar}
            className="rounded-full bg-paper py-2.5 text-center text-[0.875rem] font-medium text-ink transition-colors hover:bg-white"
          >
            Editar imóvel
          </Link>
          {/* Enquanto salva, um aviso no lugar dos botões: um clique a mais não some em silêncio
              (antes o botão só ficava meio apagado e o clique era ignorado). */}
          {ocupado ? (
            <p role="status" className="flex items-center justify-center gap-2 rounded-full bg-white/20 py-2 text-[0.8125rem] text-white">
              <span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
              Salvando…
            </p>
          ) : (
          <div className="grid grid-cols-2 gap-2 text-[0.8125rem]">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => onAcao({ tipo: "status", status: proximo.status })}
              className="rounded-full bg-white/20 py-2 text-white transition-colors hover:bg-white hover:text-ink disabled:opacity-50"
            >
              {proximo.rotulo}
            </button>
            <button
              type="button"
              disabled={ocupado}
              aria-pressed={i.destaque}
              onClick={() => onAcao({ tipo: "destaque", valor: !i.destaque })}
              className={`rounded-full py-2 transition-colors disabled:opacity-50 ${
                i.destaque ? "bg-gold text-white hover:bg-gold-deep" : "bg-white/20 text-white hover:bg-white hover:text-ink"
              }`}
            >
              {i.destaque ? "★ Destaque" : "☆ Destacar"}
            </button>
          </div>
          )}
        </div>
      </div>

      <div className="pt-4">
        <p className="eyebrow truncate text-[0.6875rem] text-graphite">
          {i.codigo} · {i.bairro ? `${i.bairro} · ${i.cidade}` : "Local não informado"}
        </p>
        <h3 className="mt-1.5 line-clamp-2 font-serif text-[1.1875rem] leading-[1.2]">
          <Link href={editar} className="after:absolute after:inset-0 focus-visible:outline-none">
            {i.titulo || <span className="italic text-graphite">Sem título</span>}
          </Link>
        </h3>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <p className="text-[1rem] font-medium tracking-tight">{i.preco == null ? "Consulte" : brl.format(i.preco)}</p>
          <p className="text-[0.75rem] text-graphite">
            {i.fotos.length} {i.fotos.length === 1 ? "foto" : "fotos"}
          </p>
        </div>
      </div>
    </article>
  );
}
