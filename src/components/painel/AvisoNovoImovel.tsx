"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { excluirImovel } from "@/app/painel/acoes";
import AvisoPainel from "./AvisoPainel";

/**
 * Aviso de imóvel recém-criado pelo botão "+" (chega com ?novo=1).
 * "Desfazer" apaga o rascunho vazio e volta ao painel.
 */
export default function AvisoNovoImovel({ id, codigo }: { id: string; codigo: string }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(true);
  const [apagando, setApagando] = useState(false);

  // Tira o ?novo=1 do endereço: recarregar a página não mostra o aviso de novo.
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  if (!aberto && !apagando) return null;
  if (apagando) return <AvisoPainel texto={`Apagando o rascunho ${codigo}…`} aoFechar={() => {}} />;

  return (
    <AvisoPainel
      texto={`${codigo} criado como rascunho. Comece pelas fotos.`}
      aoFechar={() => setAberto(false)}
      desfazer={async () => {
        setApagando(true);
        const { destino } = await excluirImovel(id);
        router.push(destino);
      }}
    />
  );
}
