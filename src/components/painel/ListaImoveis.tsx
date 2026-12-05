"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ImovelPainel, StatusImovel } from "@/lib/painel/dados";

const rotulos: Record<StatusImovel, string> = { rascunho: "Rascunho", publicado: "Publicado", vendido: "Vendido", alugado: "Alugado" };
const cores: Record<StatusImovel, string> = {
  publicado: "bg-emerald-50 text-emerald-800",
  rascunho: "bg-amber-50 text-amber-800",
  vendido: "bg-mist text-graphite",
  alugado: "bg-mist text-graphite",
};
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default function ListaImoveis({ imoveis }: { imoveis: ImovelPainel[] }) {
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<"todos" | StatusImovel>("todos");

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return imoveis.filter(
      (i) =>
        (status === "todos" || i.status === status) &&
        (!q || [i.codigo, i.titulo, i.bairro, i.cidade, i.tipo].some((t) => t.toLowerCase().includes(q))),
    );
  }, [imoveis, busca, status]);

  const contagem = (s: StatusImovel) => imoveis.filter((i) => i.status === s).length;

  return (
    <>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["todos", "publicado", "rascunho", "vendido", "alugado"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className={`rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-colors ${
                status === s ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"
              }`}
            >
              {s === "todos" ? `Todos (${imoveis.length})` : `${rotulos[s]} (${contagem(s)})`}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por código, título ou bairro"
          aria-label="Buscar imóveis"
          className="w-full rounded-full border border-line bg-white px-4 py-2 text-[0.875rem] outline-none focus:border-ink sm:w-72"
        />
      </div>

      {lista.length === 0 ? (
        <p className="mt-10 rounded-[12px] border border-dashed border-line bg-white px-6 py-12 text-center text-graphite">
          {imoveis.length === 0 ? "Nenhum imóvel cadastrado ainda." : "Nenhum imóvel encontrado com esses filtros."}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-white">
          {lista.map((i) => (
            <li key={i.id}>
              <Link href={`/painel/imoveis/${i.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-mist/60">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-[6px] bg-mist">
                  {i.fotos[0] ? (
                    <Image src={i.fotos[0].url} alt="" fill sizes="96px" className="object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-[0.6875rem] text-graphite">Sem foto</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[0.75rem] text-graphite">
                    <span className="font-medium text-ink">{i.codigo}</span>
                    <span className={`rounded-full px-2 py-0.5 ${cores[i.status]}`}>{rotulos[i.status]}</span>
                    {i.destaque && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-gold-deep">★ Destaque</span>}
                    <span>{i.finalidade === "venda" ? "Venda" : "Locação"}</span>
                  </p>
                  <p className="mt-0.5 truncate font-medium">{i.titulo}</p>
                  <p className="truncate text-[0.8125rem] text-graphite">
                    {i.tipo} · {i.bairro}, {i.cidade} · {i.fotos.length} {i.fotos.length === 1 ? "foto" : "fotos"}
                  </p>
                </div>
                <p className="hidden shrink-0 text-right text-[0.9375rem] font-medium sm:block">
                  {i.preco == null ? "Consulte" : brl.format(i.preco)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
