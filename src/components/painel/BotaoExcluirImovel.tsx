"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { excluirImovel } from "@/app/painel/acoes";
import { deixarRecado } from "@/lib/painel/recado";
import AvisoPainel from "./AvisoPainel";

export default function BotaoExcluirImovel({ id, codigo }: { id: string; codigo: string }) {
  const [excluindo, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();
  return (
    <>
      <button
        type="button"
        disabled={excluindo}
        onClick={() => {
          if (confirm(`Excluir o imóvel ${codigo} e todas as fotos dele? Não dá para desfazer.\n\nDica: para tirar do site sem apagar, mude a situação para “Rascunho” ou “Vendido”.`)) {
            setErro(null);
            iniciar(async () => {
              const r = await excluirImovel(id);
              if (r.erro !== undefined) return setErro(r.erro);
              deixarRecado(`${codigo} excluído com todas as fotos.`);
              router.replace(r.destino);
            });
          }
        }}
        className="rounded-full px-4 py-2 text-[0.875rem] text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {excluindo ? "Excluindo…" : "Excluir imóvel"}
      </button>
      {erro && <AvisoPainel texto={erro} erro aoFechar={() => setErro(null)} className="bottom-24 lg:bottom-5" />}
    </>
  );
}
