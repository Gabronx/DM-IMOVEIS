"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { excluirImovel } from "@/app/painel/acoes";
import { deixarRecado } from "@/lib/painel/recado";
import AvisoPainel from "./AvisoPainel";
import { useConfirmacao } from "./Confirmacao";

export default function BotaoExcluirImovel({ id, codigo }: { id: string; codigo: string }) {
  const [excluindo, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();
  const { confirmar, dialogo } = useConfirmacao();
  return (
    <>
      <button
        type="button"
        disabled={excluindo}
        onClick={async () => {
          const ok = await confirmar({
            titulo: `Excluir o imóvel ${codigo}?`,
            descricao: "O anúncio e todas as fotos dele serão apagados. Essa ação não pode ser desfeita.",
            dica: "Para tirar do site sem apagar, mude a situação para “Rascunho” ou “Vendido”.",
          });
          if (!ok) return;
          setErro(null);
          iniciar(async () => {
            const r = await excluirImovel(id);
            if (r.erro !== undefined) return setErro(r.erro);
            deixarRecado(`${codigo} excluído com todas as fotos.`);
            router.replace(r.destino);
          });
        }}
        className="rounded-full px-4 py-2 text-[0.875rem] text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {excluindo ? "Excluindo…" : "Excluir imóvel"}
      </button>
      {erro && <AvisoPainel texto={erro} erro aoFechar={() => setErro(null)} className="bottom-24 lg:bottom-5" />}
      {dialogo}
    </>
  );
}
