"use client";

import { useOptimistic, useTransition } from "react";
import { excluirLead, marcarLead } from "@/app/painel/acoes";
import { IconWhatsApp } from "@/components/ui/Icons";
import type { Lead } from "@/lib/painel/dados";
import { useConfirmacao } from "./Confirmacao";

const origens: Record<Lead["origem"], string> = {
  "interesse-imovel": "Interesse em imóvel",
  anuncie: "Quer anunciar",
  contato: "Contato",
  portal: "Portal",
};
const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

function whatsapp(telefone: string, nome: string) {
  let n = telefone.replace(/\D/g, "");
  if (n.length <= 11) n = `55${n}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(`Olá, ${nome.split(" ")[0]}! Aqui é a Deborah, da DM Consultoria.`)}`;
}

export default function ListaContatos({ leads }: { leads: Lead[] }) {
  const [lista, alterar] = useOptimistic(leads, (atual, mudanca: { id: string; lido?: boolean; removido?: boolean }) =>
    mudanca.removido
      ? atual.filter((l) => l.id !== mudanca.id)
      : atual.map((l) => (l.id === mudanca.id ? { ...l, lido: mudanca.lido ?? l.lido } : l)),
  );
  const [, iniciar] = useTransition();
  const { confirmar, dialogo } = useConfirmacao();

  if (lista.length === 0) {
    return (
      <p className="mt-8 rounded-[16px] bg-white px-6 py-12 text-center text-graphite">
        Nenhum contato recebido ainda. Os formulários do site aparecem aqui.
      </p>
    );
  }

  return (
    <>
      {dialogo}
      <ul className="mt-6 space-y-3">
        {lista.map((l) => (
        <li key={l.id} className={`relative rounded-[16px] p-5 ${l.lido ? "bg-white" : "bg-[linear-gradient(110deg,var(--color-gold-soft),white_55%)]"}`}>
          {!l.lido && (
            <span className="absolute -top-2.5 left-5 rounded-full bg-gold px-2.5 py-0.5 text-[0.75rem] font-semibold text-white shadow-sm">
              Novo
            </span>
          )}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[0.75rem] whitespace-nowrap text-graphite">
                <span>{origens[l.origem]}</span>
                {l.imovel_codigo && <span>· {l.imovel_codigo}</span>}
                <span>· {data.format(new Date(l.criado_em))}</span>
              </p>
              <p className="mt-1 text-[1.125rem] font-medium">{l.nome}</p>
              <p className="text-[0.875rem] text-graphite">
                <a href={`mailto:${l.email}`} className="hover:text-ink">
                  {l.email}
                </a>{" "}
                · {l.telefone}
              </p>
            </div>
            <div className="flex w-full flex-nowrap items-center gap-2 text-[0.8125rem] md:w-auto md:flex-wrap">
              <a
                href={whatsapp(l.telefone, l.nome)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Responder no WhatsApp"
                title="Responder no WhatsApp"
                className="flex size-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink text-white transition-colors hover:bg-gold md:h-auto md:w-auto md:px-4 md:py-2"
              >
                {/* Mobile: só o ícone; desktop: botão com texto, como era antes */}
                <IconWhatsApp className="size-[1.125rem] md:hidden" />
                <span className="hidden md:inline">Responder no WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  iniciar(async () => {
                    alterar({ id: l.id, lido: !l.lido });
                    await marcarLead(l.id, !l.lido);
                  })
                }
                aria-label={l.lido ? "Marcar como novo" : "Marcar como lido"}
                title={l.lido ? "Marcar como novo" : "Marcar como lido"}
                className="whitespace-nowrap rounded-full bg-mist px-4 py-2 transition-colors hover:bg-ink hover:text-white"
              >
                {/* Mobile: texto curto; desktop: texto completo, como era antes */}
                <span className="md:hidden">{l.lido ? "Desmarcar" : "Marcar"}</span>
                <span className="hidden md:inline">{l.lido ? "Marcar como novo" : "Marcar como lido"}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirmar({
                    titulo: `Apagar o contato de ${l.nome}?`,
                    descricao: "Essa ação não pode ser desfeita.",
                    rotuloConfirmar: "Apagar",
                  });
                  if (!ok) return;
                  iniciar(async () => {
                    alterar({ id: l.id, removido: true });
                    await excluirLead(l.id);
                  });
                }}
                className="ml-auto rounded-full px-3 py-2 text-red-700 hover:bg-red-50 md:ml-0"
              >
                Apagar
              </button>
            </div>
          </div>
          {(l.mensagem || Object.keys(l.extras ?? {}).length > 0) && (
            <div className="mt-3 rounded-[10px] bg-mist/60 px-4 py-3 text-[0.9375rem] leading-relaxed">
              {Object.entries(l.extras ?? {}).map(([k, v]) => (
                <p key={k}>
                  <span className="text-graphite">{k}:</span> {v}
                </p>
              ))}
              {l.mensagem && <p className="mt-1 whitespace-pre-line">{l.mensagem}</p>}
            </div>
          )}
        </li>
      ))}
      </ul>
    </>
  );
}
