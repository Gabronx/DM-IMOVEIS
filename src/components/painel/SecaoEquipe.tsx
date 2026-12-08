import Image from "next/image";
import { equipe, type MembroEquipe } from "@/content/equipe";
import type { SVGProps } from "react";
import { IconWhatsApp } from "@/components/ui/Icons";

const IconLinkedIn = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </svg>
);

const redes = [
  { chave: "linkedin", rotulo: "LinkedIn", Icone: IconLinkedIn, url: (v: string) => v },
  { chave: "whatsapp", rotulo: "WhatsApp", Icone: IconWhatsApp, url: (v: string) => `https://wa.me/${v}` },
] as const;

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

function Membro({ m }: { m: MembroEquipe }) {
  const vago = !m.nome;
  return (
    <li className="group flex items-center gap-4 rounded-[20px] bg-white p-5 md:p-6">
      <span className="relative size-14 shrink-0 overflow-hidden rounded-[14px] bg-mist md:size-16">
        {m.foto && m.nome ? (
          <Image
            src={m.foto}
            alt=""
            fill
            sizes="64px"
            className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.08]"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-[1.0625rem] font-semibold text-graphite">
            {vago ? "+" : iniciais(m.nome!)}
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[1.0625rem] font-semibold tracking-tight ${vago ? "text-graphite" : ""}`}>
          {m.nome ?? "Parceira a definir"}
        </span>
        <span className="block truncate text-[0.9375rem] text-graphite">
          {vago ? "Preencha os dados em src/content/equipe.ts" : m.cargo}
        </span>
      </span>

      {!vago && (
        <span className="flex shrink-0 items-center gap-1 self-end">
          {redes.map(({ chave, rotulo, Icone, url }) => {
            const valor = m.redes[chave];
            if (!valor) return null;
            return (
              <a
                key={chave}
                href={url(valor)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${rotulo} de ${m.nome}`}
                className="flex size-8 items-center justify-center rounded-full text-graphite transition-colors hover:bg-gold-soft hover:text-gold-deep"
              >
                <Icone className="size-[1.0625rem]" />
              </a>
            );
          })}
        </span>
      )}
    </li>
  );
}

/** Seção "Sua equipe" da página inicial do painel. Os dados ficam em src/content/equipe.ts. */
export default function SecaoEquipe() {
  return (
    <section aria-labelledby="titulo-equipe" className="mt-16 md:mt-20">
      <p className="eyebrow text-gold">Quem atende</p>
      <h2 id="titulo-equipe" className="mt-2 font-serif text-[1.625rem] leading-tight">
        Sua equipe
      </h2>
      <p className="mt-1 text-[0.9375rem] text-graphite">As pessoas que cuidam de cada imóvel e de cada cliente da DM.</p>

      <ul className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        {equipe.map((m, n) => (
          <Membro key={m.nome ?? `vaga-${n}`} m={m} />
        ))}
      </ul>
    </section>
  );
}
