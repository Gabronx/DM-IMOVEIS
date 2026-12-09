"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { excluirImovel } from "@/app/painel/acoes";
import { deixarRecado } from "@/lib/painel/recado";
import AvisoPainel from "./AvisoPainel";

/**
 * Aviso de imóvel recém-criado pelo botão "+" (chega com ?novo=1).
 * "Desfazer" apaga o rascunho vazio e volta ao painel.
 */
export default function AvisoNovoImovel({ id, codigo }: { id: string; codigo: string }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(true);
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Tira o ?novo=1 do endereço: recarregar a página não mostra o aviso de novo.
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  if (erro) return <AvisoPainel texto={erro} erro aoFechar={() => setErro(null)} />;
  if (!aberto && !apagando) return null;
  if (apagando) return <AvisoPainel texto={`Apagando o rascunho ${codigo}…`} aoFechar={() => {}} />;

  return (
    <AvisoPainel
      texto={`${codigo} criado como rascunho. Comece pelas fotos.`}
      aoFechar={() => setAberto(false)}
      desfazer={async () => {
        setApagando(true);
        const r = await excluirImovel(id);
        if (r.erro !== undefined) {
          setApagando(false);
          return setErro(r.erro);
        }
        deixarRecado(`Rascunho ${codigo} apagado.`);
        router.push(r.destino);
      }}
    />
  );
}
