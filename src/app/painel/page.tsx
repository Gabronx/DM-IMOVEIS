import { Suspense } from "react";
import { connection } from "next/server";
import BarraPainel from "@/components/painel/BarraPainel";
import Dashboard from "@/components/painel/Dashboard";
import SecaoEquipe from "@/components/painel/SecaoEquipe";
import { contarLeadsNaoLidos, listarImoveis, listarLeads } from "@/lib/painel/dados";
import { empresa } from "@/content/site";

/** Saudação pelo horário de Curitiba e o instante atual (para "parado há X dias"). Fora do componente: lê o relógio. */
function momento() {
  return { saudacao: saudacao(), agora: new Date().getTime() };
}

function saudacao() {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }).format(new Date()),
  );
  const periodo = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  return `${periodo}, ${empresa.consultora.split(" ")[0]}.`;
}

async function Conteudo() {
  await connection();
  const [imoveis, leads, naoLidos] = await Promise.all([listarImoveis(), listarLeads(), contarLeadsNaoLidos()]);
  const { saudacao: ola, agora } = momento();
  return (
    <>
      <Dashboard imoveis={imoveis} contatos={leads.slice(0, 4)} naoLidos={naoLidos} saudacao={ola} agora={agora} />
      <SecaoEquipe />
    </>
  );
}

function Esqueleto() {
  return (
    <div aria-hidden>
      <div className="h-24 w-80 animate-pulse rounded-[16px] bg-white" />
      <div className="mt-12 h-28 animate-pulse rounded-[16px] bg-white" />
      <div className="mt-14 grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-[14px] bg-white" />
        ))}
      </div>
    </div>
  );
}

export default function PainelInicio() {
  return (
    <>
      <BarraPainel atual="imoveis" />
      <main className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
        <Suspense fallback={<Esqueleto />}>
          <Conteudo />
        </Suspense>
      </main>
    </>
  );
}
