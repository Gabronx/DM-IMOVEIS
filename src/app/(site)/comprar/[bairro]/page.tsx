import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CardImovel from "@/components/imovel/CardImovel";
import { empresa, linkWhatsApp } from "@/content/site";
import { getBairrosPaginas, getImoveisDoBairro, urlImovel } from "@/lib/imoveis";
import { jsonLd as serializarJsonLd } from "@/lib/jsonld";

/**
 * Página de SEO por bairro (ex.: /comprar/agua-verde). Lista os imóveis à venda do bairro,
 * com título, descrição e dados estruturados próprios. Igual às páginas de imóvel, sai estática
 * para que um bairro inexistente devolva 404 de verdade no Netlify.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return (await getBairrosPaginas()).map((b) => ({ bairro: b.slug }));
}

function descreve(bairro: string, cidade: string) {
  return `Apartamentos, coberturas e sobrados à venda em ${bairro}, ${cidade}, selecionados com critério pela ${empresa.nomeCurto}.`;
}

export async function generateMetadata({ params }: PageProps<"/comprar/[bairro]">): Promise<Metadata> {
  const { bairro: slug } = await params;
  const dados = await getBairrosPaginas();
  const b = dados.find((x) => x.slug === slug);
  if (!b) return {};
  const titulo = `Imóveis à venda em ${b.bairro}, ${b.cidade}`;
  return {
    title: titulo,
    description: descreve(b.bairro, b.cidade),
    alternates: { canonical: `/comprar/${b.slug}` },
    openGraph: { type: "website", title: titulo, description: descreve(b.bairro, b.cidade), url: `/comprar/${b.slug}` },
  };
}

/** Cabeçalho e rodapé aparecem na hora; a lista do bairro chega logo depois (navegação instantânea). */
export default function PaginaBairro({ params }: PageProps<"/comprar/[bairro]">) {
  return (
    <>
      <Header />
      <Suspense fallback={<EsqueletoBairro />}>
        <ConteudoBairro params={params} />
      </Suspense>
      <div className="mt-28 md:mt-40">
        <Footer />
      </div>
    </>
  );
}

function EsqueletoBairro() {
  return (
    <main className="container-page pt-28 md:pt-36" aria-busy="true" aria-label="Carregando bairro">
      <div className="h-4 w-32 animate-pulse rounded bg-mist" />
      <div className="mt-6 h-12 w-3/4 max-w-xl animate-pulse rounded bg-mist" />
      <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 2xl:grid-cols-3 md:mt-16">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[4/3] animate-pulse rounded-[3px] bg-mist" />
            <div className="mt-5 h-4 w-1/3 animate-pulse rounded bg-mist" />
            <div className="mt-3 h-6 w-4/5 animate-pulse rounded bg-mist" />
          </div>
        ))}
      </div>
    </main>
  );
}

async function ConteudoBairro({ params }: { params: PageProps<"/comprar/[bairro]">["params"] }) {
  const { bairro: slug } = await params;
  const dados = await getImoveisDoBairro(slug);
  if (!dados) notFound();
  const { bairro, cidade, imoveis } = dados;
  const base = empresa.siteUrl;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: base },
        { "@type": "ListItem", position: 2, name: "Comprar", item: `${base}/comprar` },
        { "@type": "ListItem", position: 3, name: bairro, item: `${base}/comprar/${slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `Imóveis à venda em ${bairro}, ${cidade}`,
      numberOfItems: imoveis.length,
      itemListElement: imoveis.map((i, n) => ({
        "@type": "ListItem",
        position: n + 1,
        url: `${base}${urlImovel(i)}`,
        name: i.titulo,
      })),
    },
  ];

  return (
    <>
      <main id="conteudo" className="pt-28 md:pt-36">
        <div className="container-page">
          <nav aria-label="Trilha" className="text-[0.8125rem] text-graphite">
            <Link href="/comprar" className="link-underline">
              Comprar
            </Link>
            <span aria-hidden> · </span>
            <span>{bairro}</span>
          </nav>

          <header className="mt-4 max-w-3xl animate-[surgir_1.1s_var(--ease-soft)_both]">
            <p className="eyebrow text-gold">Comprar em {cidade}</p>
            <h1 className="mt-3 font-serif text-[2.75rem] leading-[1.02] md:text-[4.25rem]">
              Imóveis à venda em {bairro}
            </h1>
            <p className="mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-graphite">
              {imoveis.length} {imoveis.length === 1 ? "imóvel selecionado" : "imóveis selecionados"} em {bairro},{" "}
              {cidade}. Apartamentos, coberturas e sobrados escolhidos com critério pela {empresa.nomeCurto}.
            </p>
          </header>

          {imoveis.length > 0 ? (
            <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 2xl:grid-cols-3 md:mt-16">
              {imoveis.map((imovel, i) => (
                <li key={imovel.codigo} data-reveal style={{ "--reveal-offset": `${(i % 2) * 8}%` } as React.CSSProperties}>
                  <CardImovel imovel={imovel} formato="paisagem" prioridade={i < 2} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-12 rounded-[6px] border border-line bg-white px-6 py-16 text-center md:px-16">
              <p className="font-serif text-[2rem] leading-tight">Nenhum imóvel disponível agora em {bairro}</p>
              <p className="mx-auto mt-3 max-w-[44ch] text-graphite">
                Fale com a consultora: ela pode encontrar opções no bairro que ainda não estão no site.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <a
                  href={linkWhatsApp(`Olá! Procuro um imóvel em ${bairro}, ${cidade}. Pode me ajudar?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-ink px-6 py-3 text-[0.875rem] font-medium text-white transition-colors hover:bg-gold"
                >
                  Falar com a consultora
                </a>
              </div>
            </div>
          )}

          <div className="mt-14 md:mt-20">
            <Link href="/comprar" className="link-underline text-[0.9375rem]">
              Ver todos os imóveis à venda
            </Link>
          </div>
        </div>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializarJsonLd(jsonLd) }} />
    </>
  );
}
