import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import KeystaticApp from "./keystatic";
import { painelAtivo } from "@/lib/painel";

export const metadata: Metadata = {
  title: "Painel de conteúdo",
  robots: { index: false, follow: false },
};

/** Keystatic: só em desenvolvimento (ou no modo GitHub). Em produção a rota não existe. */
export default function LayoutPainel() {
  if (!painelAtivo) notFound();
  return (
    <Suspense>
      <KeystaticApp />
    </Suspense>
  );
}
