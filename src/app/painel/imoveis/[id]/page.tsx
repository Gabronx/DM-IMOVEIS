import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BarraPainel from "@/components/painel/BarraPainel";
import EditorImovel from "@/components/painel/EditorImovel";
import GerenciadorFotos from "@/components/painel/GerenciadorFotos";
import BotaoExcluirImovel from "@/components/painel/BotaoExcluirImovel";
import { atualizarImovel } from "@/app/painel/acoes";
import { obterImovel } from "@/lib/painel/dados";

export const metadata: Metadata = { title: "Editar imóvel" };

async function Editor({ params }: Pick<PageProps<"/painel/imoveis/[id]">, "params">) {
  const { id } = await params;
  const imovel = await obterImovel(id);
  if (!imovel) notFound();
  const novo = !imovel.titulo && imovel.fotos.length === 0;

  return (
    <>
      {/* Trilha, como no site */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] text-graphite">
        <nav aria-label="Trilha de navegação">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/painel" className="hover:text-ink">
                Seus imóveis
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-ink">
              Cód. {imovel.codigo}
            </li>
          </ol>
        </nav>
        <p className="flex items-center gap-2">
          <span className="inline-block size-1.5 rounded-full bg-gold" aria-hidden />
          Clique em qualquer texto para editar — é assim que ele aparece no site.
        </p>
      </div>

      {novo && (
        <div className="mb-6 rounded-[14px] bg-gold-soft/70 px-5 py-4 text-[0.9375rem]">
          <p className="font-medium">Novo imóvel criado como rascunho ({imovel.codigo}).</p>
          <p className="text-graphite">
            Comece pelas fotos, depois preencha título, bairro e preço. Ele só aparece no site quando você escolher “No site” e salvar.
          </p>
        </div>
      )}

      <GerenciadorFotos key={imovel.fotos.map((f) => f.id).join()} imovelId={imovel.id} fotosIniciais={imovel.fotos} />
      <EditorImovel imovel={imovel} acao={atualizarImovel.bind(null, imovel.id)} />

      <div className="mt-16 flex flex-wrap items-center justify-between gap-4 pt-6 text-[0.875rem] text-graphite">
        <p>Para tirar do site sem apagar, use a situação “Rascunho” ou “{imovel.finalidade === "aluguel" ? "Alugado" : "Vendido"}”.</p>
        <BotaoExcluirImovel id={imovel.id} codigo={imovel.codigo} />
      </div>
    </>
  );
}

export default function EditarImovel({ params }: PageProps<"/painel/imoveis/[id]">) {
  return (
    <>
      <BarraPainel atual="imoveis" />
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 md:px-8 md:pt-10">
        <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-[16px] bg-white" aria-hidden />}>
          <Editor params={params} />
        </Suspense>
      </main>
    </>
  );
}
