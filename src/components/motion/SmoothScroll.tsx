"use client";

import { useEffect } from "react";
import Lenis from "lenis";

let instancia: Lenis | null = null;

/** Pausa/retoma a rolagem da página (menus, gavetas e galeria em tela cheia). */
export function pausarRolagem(pausar: boolean) {
  document.documentElement.classList.toggle("lenis-stopped", pausar);
  if (pausar) instancia?.stop();
  else instancia?.start();
}

/** Mesmo ritmo de rolagem em todo o site. */
const OPCOES = {
  duration: 1.15,
  easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  autoRaf: true,
};

/**
 * Rolagem suave dentro de uma camada que rola sozinha (ex.: lista de fotos do imóvel).
 * A camada mantém `data-lenis-prevent`, para a rolagem da página ignorá-la. Devolve a função que desliga.
 */
export function rolagemSuaveEm(el: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const camada = new Lenis({ ...OPCOES, wrapper: el, content: el });
  return () => camada.destroy();
}

/**
 * Rolagem suave (Lenis) para a página inteira.
 * Desativada quando o usuário prefere movimento reduzido.
 * A revelação dos blocos (`data-reveal`) é feita só com CSS, em globals.css.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    instancia = new Lenis({ ...OPCOES, anchors: { offset: -96 } });

    return () => {
      instancia?.destroy();
      instancia = null;
    };
  }, []);

  return null;
}
