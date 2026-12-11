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
    <main className="flex min-h-svh items-center justify-center bg-[url(/img/fundo-painel.png)] bg-[length:420px_420px] px-4 py-12">
      <div className="w-full max-w-sm rounded-[20px] bg-white p-8 text-center">
        <Image src="/img/simbolo-dm-preto.png" alt="DM Consultoria Patrimonial" width={77} height={36} loading="eager" className="mx-auto h-9 w-auto" />
        <h1 className="mt-6 font-serif text-[1.625rem] leading-tight">Painel administrativo</h1>
        <p className="mt-1 text-[0.9375rem] text-graphite">Acesse com suas credenciais.</p>
        <div className="mt-8 text-left">
          <Suspense fallback={null}>
            <Formulario searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
