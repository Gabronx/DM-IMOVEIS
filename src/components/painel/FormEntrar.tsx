"use client";

import { useActionState, useEffect } from "react";
import { entrar, type EstadoLogin } from "@/app/painel/acoes";

export default function FormEntrar({ volta }: { volta: string }) {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});
  // Login aceito: carrega o painel do zero, já com o cookie da sessão.
  useEffect(() => {
    if (estado.destino) window.location.assign(estado.destino);
  }, [estado.destino]);
  const entrando = enviando || !!estado.destino;
  const campo =
    "mt-1.5 w-full rounded-[10px] bg-mist px-4 py-3 text-[1rem] outline-none transition-colors focus:bg-gold-soft/60";
  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="volta" value={volta} />
      <label className="block text-[0.875rem] font-medium">
        E-mail
        <input name="email" type="email" autoComplete="email" required className={campo} />
      </label>
      <label className="block text-[0.875rem] font-medium">
        Senha
        <input name="senha" type="password" autoComplete="current-password" required className={campo} />
      </label>
      {estado.erro && (
        <p role="alert" className="rounded-[10px] bg-red-50 px-4 py-3 text-[0.875rem] text-red-800">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={entrando}
        className="w-full rounded-full bg-ink py-3.5 text-[0.9375rem] font-medium text-white transition-colors hover:bg-gold disabled:opacity-60"
      >
        {entrando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
