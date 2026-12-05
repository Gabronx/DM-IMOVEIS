import Link from "next/link";
import { Suspense } from "react";
import BarraPainel from "@/components/painel/BarraPainel";
import ListaImoveis from "@/components/painel/ListaImoveis";
import { listarImoveis } from "@/lib/painel/dados";

async function Imoveis() {
  const imoveis = await listarImoveis();
  return <ListaImoveis imoveis={imoveis} />;
}

export default function PainelImoveis() {
  return (
    <>
      <BarraPainel atual="imoveis" />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-[2.25rem] leading-tight">Imóveis</h1>
            <p className="text-[0.9375rem] text-graphite">Só os imóveis &quot;Publicado&quot; aparecem no site.</p>
          </div>
          <Link
            href="/painel/imoveis/novo"
            className="rounded-full bg-ink px-5 py-3 text-[0.9375rem] font-medium text-white transition-colors hover:bg-gold"
          >
            + Novo imóvel
          </Link>
        </div>
        <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-[12px] bg-white" />}>
          <Imoveis />
        </Suspense>
      </main>
    </>
  );
}
