"use client";

/** Aviso escuro no pé da tela do painel (o mesmo das ações rápidas do card), com "Desfazer" opcional. */
export default function AvisoPainel({
  texto,
  erro = false,
  desfazer,
  aoFechar,
  className = "bottom-5",
}: {
  texto: string;
  erro?: boolean;
  desfazer?: () => void;
  aoFechar: () => void;
  /** Altura do aviso; no editor ele sobe acima da barra de salvar do celular. */
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-4 z-50 ${className} mx-auto flex max-w-lg items-center gap-4 rounded-full bg-ink px-5 py-3 text-[0.875rem] text-white animate-[surgir_0.5s_var(--ease-soft)_both]`}
    >
      <span className={`flex-1 ${erro ? "text-[#f3c4bd]" : ""}`}>{texto}</span>
      {desfazer && (
        <button
          type="button"
          onClick={() => {
            aoFechar();
            desfazer();
          }}
          className="font-medium text-[#d9c08a] hover:text-white"
        >
          Desfazer
        </button>
      )}
      <button type="button" onClick={aoFechar} aria-label="Fechar aviso" className="text-white/60 hover:text-white">
        ✕
      </button>
    </div>
  );
}
