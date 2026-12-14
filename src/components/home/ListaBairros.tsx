"use client";

import { useState } from "react";
import Link from "next/link";
import { IconSeta } from "@/components/ui/Icons";
import { slugificar } from "@/lib/slug";

type Bairro = { bairro: string; cidade: string; total: number };

/** Quantos bairros aparecem antes do "Ver mais bairros" (os com mais imóveis vêm primeiro). */
const INICIAIS = 12;

/** Lista "Explore por bairro" da home: mostra os principais e abre o restante num clique. */
export default function ListaBairros({ bairros }: { bairros: Bairro[] }) {
  const [todos, setTodos] = useState(false);
  const principais = bairros.slice(0, INICIAIS);
  const restantes = bairros.slice(INICIAIS);

  return (
    <div data-reveal>
      <Grade itens={principais} className="border-t border-line" />
      {/* Os demais entram num bloco abaixo (os de cima não trocam de coluna), todos juntos com um leve
          deslize. Só opacidade e transform: roda na GPU, sem recalcular o layout da página a cada quadro. */}
      {todos && <Grade id="mais-bairros" itens={restantes} className="animate-[surgir_0.45s_var(--ease-soft)_both]" />}

      {restantes.length > 0 && (
        <button
          type="button"
          aria-expanded={todos}
          aria-controls="mais-bairros"
          onClick={() => setTodos((v) => !v)}
          className="mt-8 inline-flex items-center gap-2 text-[0.9375rem] link-underline"
        >
          {todos ? "Ver menos bairros" : `Ver mais bairros (${restantes.length})`}
          <IconSeta className={`size-4 text-gold transition-transform duration-300 ${todos ? "-rotate-90" : "rotate-90"}`} />
        </button>
      )}
    </div>
  );
}

/** Celular: grade de 2 colunas (dois bairros por linha); telas maiores: 2 colunas corridas. */
function Grade({ itens, id, className = "" }: { itens: Bairro[]; id?: string; className?: string }) {
  return (
    <ul id={id} className={`grid grid-cols-2 gap-x-4 sm:block sm:columns-2 sm:gap-x-10 ${className}`}>
      {itens.map((b) => (
        <li key={`${b.bairro}-${b.cidade}`} className="break-inside-avoid border-b border-line">
          <Link href={`/comprar/${slugificar(b.bairro)}`} className="group flex items-center justify-between gap-4 py-4">
            <span className="min-w-0">
              <span className="block font-serif text-[1.25rem] leading-tight transition-colors duration-300 group-hover:text-gold sm:text-[1.5rem]">
                {b.bairro}
              </span>
              <span className="text-[0.8125rem] text-graphite">
                {b.cidade} · {b.total} {b.total === 1 ? "imóvel" : "imóveis"}
              </span>
            </span>
            <IconSeta className="hidden size-5 shrink-0 -translate-x-2 text-gold opacity-0 sm:block transition-all duration-500 ease-[var(--ease-soft)] group-hover:translate-x-0 group-hover:opacity-100" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
