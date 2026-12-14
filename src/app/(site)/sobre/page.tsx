import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Parallax from "@/components/motion/Parallax";
import Avaliacoes from "@/components/home/Avaliacoes";
import RetratoConsultora from "@/components/ui/RetratoConsultora";
import { IconChave, IconEtiqueta, IconLaudo, IconPatrimonio } from "@/components/ui/Icons";
import { empresa, linkWhatsApp } from "@/content/site";
import { getHome, getSobre } from "@/lib/conteudo";

/** Ícone de cada serviço, pela primeira palavra do título (os títulos vêm do conteúdo editável). */
const ICONE_SERVICO = { compra: IconChave, venda: IconEtiqueta, "avaliação": IconLaudo, consultoria: IconPatrimonio };
const iconeServico = (titulo: string) =>
  ICONE_SERVICO[titulo.trim().split(/\s+/)[0].toLowerCase() as keyof typeof ICONE_SERVICO];

export const metadata: Metadata = {
  title: "A consultoria",
  description: `Conheça a ${empresa.nome} e a consultora ${empresa.consultora}: atendimento imobiliário próximo, transparente e cuidadoso em Curitiba.`,
  alternates: { canonical: "/sobre" },
};

export default async function Sobre() {
  const [paginaSobre, { servicos }] = await Promise.all([getSobre(), getHome()]);
  return (
    <>
      <Header />
      <main id="conteudo" className="pt-28 md:pt-36">
        {/* ---------- Abertura ---------- */}
        <div className="container-page grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-20">
          <header className="animate-[surgir_1.1s_var(--ease-soft)_both]">
            <p className="eyebrow text-gold">A consultoria</p>
            <h1 className="mt-3 font-serif text-[2.75rem] leading-[1.02] text-balance md:text-[4.25rem]">
              {paginaSobre.titulo}
            </h1>
            <p className="mt-6 max-w-[54ch] text-[1.125rem] leading-[1.75] text-graphite">{paginaSobre.introducao}</p>
          </header>

          <RetratoConsultora pagina="sobre" prioridade className="animate-[surgir_1.3s_var(--ease-soft)_0.15s_both]" />
        </div>

        {/* Celular: a história vem antes da imagem larga (foto da consultora + faixa uma embaixo da outra ficava pesado) */}
        <div className="flex flex-col">
          {/* ---------- Imagem com parallax ---------- */}
          <div className="relative mt-16 h-[52vh] min-h-[320px] overflow-hidden max-md:order-last md:mt-36 md:h-[70vh]">
            <Parallax velocidade={0.25} className="absolute inset-x-0 -top-[20%] h-[140%]">
              <Image src={paginaSobre.imagemFaixa ?? "/img/site/hero/imagem.jpg"} alt="" fill sizes="(max-width: 767px) 240vw, 100vw" quality={85} className="object-cover" />
            </Parallax>
          </div>

          {/* ---------- História ---------- */}
          <section aria-labelledby="historia" className="container-page grid gap-10 pt-16 md:grid-cols-[1fr_1.4fr] md:gap-20 md:pt-24">
            <h2 id="historia" data-reveal className="font-serif text-[2.5rem] leading-[1.05] md:text-[3.25rem]">
              {paginaSobre.tituloHistoria}
            </h2>
            <div data-reveal className="space-y-6 text-[1.0625rem] leading-[1.8] text-graphite">
              {paginaSobre.historia.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
        </div>

        {/* ---------- Serviços ---------- */}
        <section aria-labelledby="servicos" className="container-page pt-16 md:pt-24">
          <h2 id="servicos" data-reveal className="font-serif text-[2.5rem] leading-[1.05] md:text-[3.25rem]">
            O que fazemos
          </h2>
          {/* Título em cima e serviços em duas colunas. A linha de cima é uma só (no ul); as de baixo ficam por coluna. */}
          <ul className="mt-10 grid border-t border-line md:mt-14 md:grid-cols-2 md:gap-x-20">
            {servicos.map((s) => {
              const Icone = iconeServico(s.titulo);
              return (
                <li
                  key={s.titulo}
                  data-reveal
                  className="border-t border-line py-7 first:border-t-0 md:py-8 md:[&:nth-child(2)]:border-t-0"
                >
                  {Icone && <Icone className="mb-4 size-6 text-gold" />}
                  <h3 className="font-serif text-[1.5rem] leading-tight md:text-[1.75rem]">{s.titulo}</h3>
                  <p className="mt-2 max-w-[46ch] leading-relaxed text-graphite">{s.texto}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <Avaliacoes />

        {/* ---------- Chamada ---------- */}
        <section className="container-page">
          <div data-reveal className="flex flex-col items-start gap-8 border-t border-line pt-16 md:flex-row md:items-end md:justify-between">
            <p className="font-serif text-[2.5rem] leading-[1.05] md:text-[3.25rem]">
              {/* Duas linhas no computador; no celular quebra naturalmente */}
              <span className="md:block md:whitespace-nowrap">Seu próximo passo começa</span>{" "}
              <span className="md:block md:whitespace-nowrap">com uma boa conversa.</span>
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={linkWhatsApp("Olá! Vim pela página da consultoria e gostaria de conversar.")}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-ink px-6 py-3 text-[0.875rem] font-medium text-white transition-colors duration-300 hover:bg-gold"
              >
                Falar com a consultora
              </a>
              <Link
                href="/comprar"
                className="rounded-full border border-ink/20 px-6 py-3 text-[0.875rem] transition-colors hover:border-ink"
              >
                Ver imóveis
              </Link>
            </div>
          </div>
        </section>
      </main>
      <div className="mt-28 md:mt-40">
        <Footer />
      </div>
    </>
  );
}
