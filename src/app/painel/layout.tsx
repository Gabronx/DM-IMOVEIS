import type { Metadata } from "next";
import "./painel.css";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel DM" },
  robots: { index: false, follow: false },
};

/** O painel não usa o cabeçalho/rodapé do site: cada página monta a sua barra (ver BarraPainel). */
export default function LayoutPainel({ children }: LayoutProps<"/painel">) {
  return <div className="painel min-h-svh bg-mist/60">{children}</div>;
}
