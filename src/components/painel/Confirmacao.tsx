"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Entrada animada por CSS (keyframes do site): o fundo faz fade e o cartão sobe suave.

export type OpcoesConfirmacao = {
  titulo: string;
  descricao?: string;
  /** Texto de apoio destacado (ex.: alternativa menos drástica). */
  dica?: string;
  rotuloConfirmar?: string;
  rotuloCancelar?: string;
};

/**
 * Confirmação com a cara do site, no lugar do confirm() nativo do navegador (que é feio e
 * destoa do painel). Uso:
 *
 *   const { confirmar, dialogo } = useConfirmacao();
 *   if (!(await confirmar({ titulo: "Excluir?", descricao: "Não dá para desfazer." }))) return;
 *   // ...e renderize {dialogo} no JSX do componente.
 */
export function useConfirmacao() {
  const [opcoes, setOpcoes] = useState<OpcoesConfirmacao | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirmar = useCallback((o: OpcoesConfirmacao) => {
    setOpcoes(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const responder = useCallback((ok: boolean) => {
    setOpcoes(null);
    resolver.current?.(ok);
    resolver.current = null;
  }, []);

  const dialogo = opcoes ? <Dialogo {...opcoes} aoResponder={responder} /> : null;
  return { confirmar, dialogo };
}

function Dialogo({
  titulo,
  descricao,
  dica,
  rotuloConfirmar = "Excluir",
  rotuloCancelar = "Cancelar",
  aoResponder,
}: OpcoesConfirmacao & { aoResponder: (ok: boolean) => void }) {
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const tituloId = useId();

  useEffect(() => {
    // Foco começa no "Cancelar": numa ação destrutiva, a opção segura é a padrão.
    cancelarRef.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoResponder(false);
    };
    document.addEventListener("keydown", tecla);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = anterior;
    };
  }, [aoResponder]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby={tituloId}>
      {/* Fundo: clicar fora cancela */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Cancelar"
        onClick={() => aoResponder(false)}
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm animate-[aparecer_0.2s_var(--ease-soft)]"
      />
      <div className="relative w-full max-w-md rounded-[18px] bg-paper p-6 shadow-2xl animate-[surgir_0.25s_var(--ease-soft)] md:p-8">
        {/* Fonte do painel (SF Pro Display / Inter) em semibold. Aplicada aqui direto porque o modal
           é portado para o body, fora do escopo .painel que remapeia as fontes. */}
        <h2
          id={tituloId}
          className="text-[1.5rem] font-semibold leading-tight tracking-[-0.028em] text-ink md:text-[1.75rem]"
          style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", var(--font-inter), "Segoe UI", system-ui, sans-serif' }}
        >
          {titulo}
        </h2>
        {descricao && <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-graphite">{descricao}</p>}
        {dica && <p className="mt-3.5 rounded-[10px] bg-gold-soft/40 px-4 py-3 text-[0.8125rem] leading-relaxed text-graphite">{dica}</p>}
        <div className="mt-7 flex justify-end gap-3">
          <button
            ref={cancelarRef}
            type="button"
            onClick={() => aoResponder(false)}
            className="rounded-full px-5 py-2.5 text-[0.875rem] font-medium text-graphite transition-colors hover:bg-mist"
          >
            {rotuloCancelar}
          </button>
          <button
            type="button"
            onClick={() => aoResponder(true)}
            className="rounded-full bg-red-600 px-5 py-2.5 text-[0.875rem] font-medium text-white transition-colors hover:bg-red-700"
          >
            {rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
