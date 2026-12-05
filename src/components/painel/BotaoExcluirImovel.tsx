"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { excluirImovel } from "@/app/painel/acoes";

export default function BotaoExcluirImovel({ id, codigo }: { id: string; codigo: string }) {
  const [excluindo, iniciar] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={excluindo}
      onClick={() => {
        if (confirm(`Excluir o imóvel ${codigo} e todas as fotos dele? Não dá para desfazer.\n\nDica: para tirar do site sem apagar, mude a situação para “Rascunho”, “Vendido” ou “Alugado”.`)) {
          iniciar(async () => {
            const { destino } = await excluirImovel(id);
            router.replace(destino);
          });
        }
      }}
      className="rounded-full px-4 py-2 text-[0.875rem] text-red-700 hover:bg-red-50 disabled:opacity-50"
    >
      {excluindo ? "Excluindo…" : "Excluir imóvel"}
    </button>
  );
}
