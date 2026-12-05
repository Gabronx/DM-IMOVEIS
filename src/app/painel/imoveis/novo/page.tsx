import type { Metadata } from "next";
import Link from "next/link";
import BarraPainel from "@/components/painel/BarraPainel";
import FormImovel from "@/components/painel/FormImovel";
import { criarImovel } from "@/app/painel/acoes";

export const metadata: Metadata = { title: "Novo imóvel" };

export default function NovoImovel() {
  return (
    <>
      <BarraPainel atual="imoveis" />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
        <Link href="/painel" className="text-[0.875rem] text-graphite hover:text-ink">
          ← Imóveis
        </Link>
        <h1 className="mt-2 font-serif text-[2.25rem] leading-tight">Novo imóvel</h1>
        <p className="mb-6 text-[0.9375rem] text-graphite">Preencha os dados. Depois de criar, você adiciona as fotos.</p>
        <FormImovel acao={criarImovel} novo />
      </main>
    </>
  );
}
