import type { Metadata } from "next";
import { Suspense } from "react";
import BarraPainel from "@/components/painel/BarraPainel";
import ListaContatos from "@/components/painel/ListaContatos";
import { listarLeads } from "@/lib/painel/dados";

export const metadata: Metadata = { title: "Contatos" };

async function Contatos() {
  return <ListaContatos leads={await listarLeads()} />;
}

export default function PainelContatos() {
  return (
    <>
      <BarraPainel atual="contatos" />
      <main className="mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-10">
        <h1 className="font-serif text-[1.875rem] leading-tight">Contatos recebidos</h1>
        <p className="text-[0.9375rem] text-graphite">Tudo o que chega pelos formulários do site.</p>
        <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-[16px] bg-white" />}>
          <Contatos />
        </Suspense>
      </main>
    </>
  );
}
