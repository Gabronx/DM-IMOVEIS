import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BarraPainel from "@/components/painel/BarraPainel";
import FormImovel from "@/components/painel/FormImovel";
import GerenciadorFotos from "@/components/painel/GerenciadorFotos";
import BotaoExcluirImovel from "@/components/painel/BotaoExcluirImovel";
import { atualizarImovel } from "@/app/painel/acoes";
import { obterImovel } from "@/lib/painel/dados";

export const metadata: Metadata = { title: "Editar imóvel" };

async function Editor({ params, searchParams }: Pick<PageProps<"/painel/imoveis/[id]">, "params" | "searchParams">) {
  const [{ id }, { novo }] = await Promise.all([params, searchParams]);
  const imovel = await obterImovel(id);
  if (!imovel) notFound();
  const publicado = imovel.status === "publicado";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.8125rem] font-medium text-graphite">{imovel.codigo}</p>
          <h1 className="font-serif text-[2rem] leading-tight md:text-[2.25rem]">{imovel.titulo}</h1>
        </div>
        {publicado && imovel.fotos.length > 0 && (
          <Link href={`/imovel/${imovel.slug}`} target="_blank" className="text-[0.875rem] underline underline-offset-4">
            Ver no site ↗
          </Link>
        )}
      </div>

      {novo && (
        <p className="mt-4 rounded-[10px] bg-emerald-50 px-4 py-3 text-[0.9375rem] text-emerald-900">
          Imóvel criado! Agora adicione as fotos e, quando estiver pronto, mude a situação para “Publicado”.
        </p>
      )}
      {publicado && imovel.fotos.length === 0 && (
        <p className="mt-4 rounded-[10px] bg-amber-50 px-4 py-3 text-[0.9375rem] text-amber-900">
          Este imóvel está “Publicado”, mas só aparece no site depois de ter pelo menos uma foto.
        </p>
      )}

      <div className="mt-6 space-y-6">
        <GerenciadorFotos key={imovel.fotos.map((f) => f.id).join()} imovelId={imovel.id} fotosIniciais={imovel.fotos} />
        <FormImovel acao={atualizarImovel.bind(null, imovel.id)} imovel={imovel} />
        <div className="flex justify-end">
          <BotaoExcluirImovel id={imovel.id} codigo={imovel.codigo} />
        </div>
      </div>
    </>
  );
}

export default function EditarImovel({ params, searchParams }: PageProps<"/painel/imoveis/[id]">) {
  return (
    <>
      <BarraPainel atual="imoveis" />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
        <Link href="/painel" className="text-[0.875rem] text-graphite hover:text-ink">
          ← Imóveis
        </Link>
        <div className="mt-2">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-[12px] bg-white" />}>
            <Editor params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
