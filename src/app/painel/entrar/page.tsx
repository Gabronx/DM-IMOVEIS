import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import FormEntrar from "@/components/painel/FormEntrar";

export const metadata: Metadata = { title: "Entrar" };

async function Formulario({ searchParams }: { searchParams: PageProps<"/painel/entrar">["searchParams"] }) {
  const { volta } = await searchParams;
  return <FormEntrar volta={typeof volta === "string" ? volta : "/painel"} />;
}

export default function PaginaEntrar({ searchParams }: PageProps<"/painel/entrar">) {
  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-[14px] border border-line bg-white p-8 shadow-[0_24px_50px_-30px_rgba(3,3,26,0.35)]">
        <Image src="/img/logo-dm-preta.png" alt="DM Consultoria Patrimonial" width={72} height={40} className="h-9 w-auto" />
        <h1 className="mt-6 font-serif text-[2rem] leading-tight">Painel da consultora</h1>
        <p className="mt-1 text-[0.9375rem] text-graphite">Entre para cadastrar e editar os imóveis do site.</p>
        <div className="mt-8">
          <Suspense fallback={null}>
            <Formulario searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
