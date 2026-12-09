"use client";

import { useLayoutEffect, useRef, useState, type InputHTMLAttributes, type KeyboardEvent } from "react";

/**
 * Campo em reais com pontuação em tempo real: digitar 1000000 mostra "1.000.000,00".
 * Os números entram nos reais (o cursor fica antes da vírgula); digitar "," passa para os centavos.
 * Funciona no teclado do celular (que não manda teclas uma a uma): tudo é lido do texto do campo.
 * O servidor recebe o texto formatado e já entende "1.000.000,50" (ver numero() em painel/acoes.ts).
 */
const milhar = (digitos: string) => digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const soDigitos = (v: string) => v.replace(/\D/g, "");

function inicial(v: number | null) {
  if (v == null) return { reais: "", centavos: "" };
  const [r, c = ""] = v.toFixed(2).split(".");
  return { reais: r, centavos: c === "00" ? "" : c };
}

export default function CampoMoeda({
  valor,
  onAlterar,
  ...props
}: {
  valor: number | null;
  /** Chamado a cada mudança feita pelo teclado (as teclas não geram o evento de mudança do formulário). */
  onAlterar?: () => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange">) {
  const [estado, setEstado] = useState(() => ({ ...inicial(valor), emCentavos: false }));
  const ref = useRef<HTMLInputElement>(null);

  const { reais, centavos, emCentavos } = estado;
  const texto =
    reais === "" && !emCentavos ? "" : `${milhar(reais || "0")},${emCentavos ? centavos : centavos.padEnd(2, "0")}`;

  // Digitando os reais, o cursor fica antes da vírgula (senão o número cairia nos centavos).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement !== el || !texto) return;
    const pos = emCentavos ? texto.length : texto.length - 3;
    el.setSelectionRange(pos, pos);
  }, [texto, emCentavos]);

  type Estado = typeof estado;
  const semZeros = (d: string) => d.replace(/^0+(?=\d)/, "");

  /** Celular e colar: lê o texto inteiro do campo (o teclado virtual não manda as teclas uma a uma). */
  function aoDigitar(bruto: string) {
    setEstado((p: Estado): Estado => {
      const virgulas = bruto.split(",").length - 1;
      // Apagou a vírgula (ou campo vazio): tudo é real
      if (virgulas === 0) return { reais: semZeros(soDigitos(bruto)), centavos: "", emCentavos: false };
      const corte = bruto.lastIndexOf(",");
      const novosReais = semZeros(soDigitos(bruto.slice(0, corte)));
      const direita = soDigitos(bruto.slice(corte + 1));
      // Digitou uma vírgula nova: começa os centavos
      if (virgulas > 1) return { reais: novosReais || "0", centavos: "", emCentavos: true };
      const centavosAntes = p.emCentavos ? p.centavos : p.centavos.padEnd(2, "0");
      if (!p.emCentavos && direita === centavosAntes) return { ...p, reais: novosReais };
      return { reais: novosReais || "0", centavos: direita.slice(0, 2), emCentavos: true };
    });
  }

  /**
   * Teclado do computador: cada tecla muda o valor a partir do estado anterior, sem depender do cursor.
   * (Digitando rápido, ",5" chegava antes do cursor ir para os centavos e o 5 caía nos reais.)
   */
  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.currentTarget;
    const tudoSelecionado = el.value !== "" && el.selectionStart === 0 && el.selectionEnd === el.value.length;
    const vazio = { reais: "", centavos: "", emCentavos: false };
    const k = e.key;
    if (/^\d$/.test(k)) {
      e.preventDefault();
      setEstado((p) => {
        const b = tudoSelecionado ? vazio : p;
        if (b.emCentavos) return b.centavos.length < 2 ? { ...b, centavos: b.centavos + k } : b;
        return { ...b, reais: semZeros(b.reais + k) };
      });
    } else if (k === "," || k === ".") {
      e.preventDefault();
      setEstado((p) => {
        const b = tudoSelecionado ? vazio : p;
        return b.emCentavos ? b : { ...b, reais: b.reais || "0", centavos: "", emCentavos: true };
      });
    } else if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      setEstado((p) => {
        if (tudoSelecionado) return vazio;
        if (p.emCentavos) return p.centavos ? { ...p, centavos: p.centavos.slice(0, -1) } : { ...p, emCentavos: false };
        return { ...p, reais: p.reais.slice(0, -1) };
      });
    }
    if (e.defaultPrevented) onAlterar?.();
  }

  return (
    <input
      {...props}
      ref={ref}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={texto}
      onChange={(e) => aoDigitar(e.target.value)}
      onKeyDown={(e) => {
        aoTeclar(e);
        props.onKeyDown?.(e);
      }}
      onBlur={(e) => {
        if (emCentavos) setEstado((v) => ({ ...v, centavos: v.centavos === "00" ? "" : v.centavos.padEnd(2, "0"), emCentavos: false }));
        props.onBlur?.(e);
      }}
    />
  );
}
