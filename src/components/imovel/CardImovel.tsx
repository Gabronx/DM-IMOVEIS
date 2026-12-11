import Image from "next/image";
import Link from "next/link";
import Caracteristicas from "./Caracteristicas";
import { formatarPreco, localImovel, urlImovel, type Imovel } from "@/lib/imoveis";

const selo = "rounded-full px-3 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.14em]";

export default function CardImovel({
  imovel,
  prioridade = false,
  formato = "retrato",
}: {
  imovel: Imovel;
  prioridade?: boolean;
  formato?: "retrato" | "paisagem";
}) {
  return (
    <article className="group relative flex h-full flex-col">
      <div
        className={`relative overflow-hidden rounded-[3px] bg-mist ${
          formato === "retrato" ? "aspect-[4/5]" : "aspect-[4/3]"
        }`}
      >
        <Image
          src={imovel.fotos[0]}
          alt={`${imovel.tipo} no ${imovel.bairro}, ${imovel.cidade}`}
          fill
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
          {...(prioridade ? { loading: "eager", fetchPriority: "high" } : {})}
          className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.045]"
        />
        {/* Selos: tipo e Reservado em cima; Estuda permuta embaixo à direita; Exclusivo é a faixa no pé da foto */}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {/* Sem backdrop-blur: com um por card, a rolagem de listas longas pesava */}
          <span className={`${selo} min-w-0 truncate bg-paper/95 text-ink`}>{imovel.tipo}</span>
          {imovel.reservado && <span className={`${selo} shrink-0 bg-gold text-white`}>Reservado</span>}
        </div>
        {imovel.aceitaPermuta && (
          <span className={`${selo} absolute right-3 bg-[#b5965a] text-white ${imovel.exclusivo ? "bottom-10" : "bottom-3"}`}>Estuda permuta</span>
        )}
        {imovel.exclusivo && (
          <span className="absolute inset-x-0 bottom-0 bg-black py-1.5 text-center text-[0.6875rem] font-medium uppercase leading-4 tracking-[0.14em] text-white">
            Exclusivo
          </span>
        )}
      </div>

      {/* O preço fica sempre no pé do card, alinhado com os vizinhos mesmo quando o título ocupa 1 linha só */}
      <div className="flex flex-1 flex-col pt-5">
        <p className="eyebrow text-[0.6875rem] text-graphite">{localImovel(imovel)}</p>
        <h3 className="mt-2 font-serif text-[1.5rem] leading-[1.15] font-medium text-balance line-clamp-2">
          <Link href={urlImovel(imovel)} className="after:absolute after:inset-0">
            {imovel.titulo}
          </Link>
        </h3>
        <Caracteristicas imovel={imovel} className="mt-4 mb-5" />
        <div className="mt-auto flex items-baseline justify-between border-t border-line pt-4">
          <p className="text-[1.0625rem] font-medium tracking-tight">{formatarPreco(imovel.preco)}</p>
          <p className="text-[0.75rem] text-graphite">Cód. {imovel.codigo}</p>
        </div>
      </div>
    </article>
  );
}
