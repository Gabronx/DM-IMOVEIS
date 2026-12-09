import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { sair } from "@/app/painel/acoes";
import { contarLeadsNaoLidos } from "@/lib/painel/dados";

async function ContadorContatos() {
  const n = await contarLeadsNaoLidos();
  return n > 0 ? (
    <span className="ml-1.5 rounded-full bg-gold px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white">{n}</span>
  ) : null;
}

/** Barra superior do painel. `atual` destaca a seção aberta. */
export default function BarraPainel({ atual }: { atual: "imoveis" | "contatos" }) {
  const link = (ativo: boolean) =>
    `rounded-full px-4 py-2 text-[0.875rem] transition-colors ${ativo ? "bg-ink text-white" : "text-graphite hover:bg-white hover:text-ink"}`;
  return (
    <header className="sticky top-0 z-30 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <Link href="/painel" className="flex items-center gap-3" aria-label="Painel — imóveis">
          <Image src="/img/simbolo-dm-preto.png" alt="" width={51} height={24} loading="eager" className="h-6 w-auto" />
          <span className="text-[0.8125rem] font-medium uppercase tracking-[0.14em] text-graphite">Painel</span>
        </Link>
        <nav aria-label="Painel" className="order-3 flex w-full gap-1 sm:order-none sm:w-auto">
          <Link href="/painel" className={link(atual === "imoveis")} aria-current={atual === "imoveis" ? "page" : undefined}>
            Imóveis
          </Link>
          <Link href="/painel/contatos" className={link(atual === "contatos")} aria-current={atual === "contatos" ? "page" : undefined}>
            Contatos
            <Suspense fallback={null}>
              <ContadorContatos />
            </Suspense>
          </Link>
        </nav>
        <div className="flex items-center gap-2 text-[0.875rem]">
          <Link href="/" target="_blank" className="rounded-full px-3 py-2 text-graphite hover:text-ink">
            Ver site ↗
          </Link>
          <form action={sair}>
            <button type="submit" className="rounded-full bg-mist px-4 py-2 transition-colors hover:bg-ink hover:text-white">
              Sair
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
