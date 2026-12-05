import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel DM" },
  robots: { index: false, follow: false },
};

/** O painel não usa o cabeçalho/rodapé do site: cada página monta a sua barra (ver BarraPainel). */
export default function LayoutPainel({ children }: LayoutProps<"/painel">) {
  return <div className="min-h-svh bg-mist/50">{children}</div>;
}
