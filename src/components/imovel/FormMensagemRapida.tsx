"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { enviarInteresse, type EstadoForm } from "@/app/acoes";
import { AlertaErro, BotaoEnviar, Campo, Consentimento, Honeypot, Sucesso, a11y, campoCls, useAntispam } from "@/components/form/Campos";

const inicial: EstadoForm = { status: "inicial" };

/** Mensagens prontas: um toque acrescenta o texto à mensagem. */
const atalhos = [
  { texto: "Quando posso visitar?", assunto: "Agendar uma visita" },
  { texto: "Tenho interesse, está disponível?", assunto: "Mais informações" },
  { texto: "Aceita financiamento?", assunto: "Mais informações" },
  { texto: "Aceita proposta?", assunto: "Fazer uma proposta" },
];

/**
 * Formulário curto do card ao lado da lista de fotos (como nos portais): primeiro a mensagem;
 * ao tocar em "Enviar", abrem os dados de contato. Usa o mesmo envio do "Tenho interesse".
 */
export default function FormMensagemRapida({ codigo }: { codigo: string }) {
  const [estado, acao, enviando] = useActionState(enviarInteresse, inicial);
  const enviar = useAntispam(acao);
  const id = useId();
  const v = estado.valores ?? {};
  const e = estado.erros ?? {};
  const padrao = `Olá! Tenho interesse no imóvel cód. ${codigo}.`;
  const [mensagem, setMensagem] = useState(v.mensagem ?? padrao);
  const [assunto, setAssunto] = useState(v.assunto ?? "Mais informações");
  const [usados, setUsados] = useState<string[]>([]);
  // Depois de um envio com erro, os dados de contato continuam abertos
  const [dados, setDados] = useState(estado.status === "erro");
  const nome = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (dados) nome.current?.focus();
  }, [dados]);

  if (estado.status === "ok") {
    return <Sucesso moldura={false} titulo="Recebemos a sua mensagem." texto="A consultora vai retornar em breve pelo telefone ou e-mail informado." />;
  }

  const usarAtalho = (a: (typeof atalhos)[number]) => {
    setMensagem((m) => (m.trim() === padrao || !m.trim() ? a.texto : `${m.trim()} ${a.texto}`));
    if (a.assunto !== "Mais informações") setAssunto(a.assunto);
    setUsados((u) => [...u, a.texto]);
  };

  return (
    <form action={enviar} noValidate className="space-y-4">
      <input type="hidden" name="codigo" value={codigo} />
      <input type="hidden" name="assunto" value={assunto} />
      <Honeypot />

      {/* Ao abrir os dados de contato, as mensagens prontas saem para o card caber na tela */}
      <div className={dados ? "hidden" : "flex flex-wrap gap-2"}>
        {atalhos.map((a) => {
          const usado = usados.includes(a.texto);
          return (
            <button
              key={a.texto}
              type="button"
              disabled={usado}
              onClick={() => usarAtalho(a)}
              className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.8125rem] transition-colors hover:border-ink disabled:border-ink disabled:bg-ink disabled:text-white"
            >
              {a.texto}
              <span aria-hidden className="text-[0.875rem] leading-none">
                {usado ? "✓" : "+"}
              </span>
            </button>
          );
        })}
      </div>

      <div>
        <label htmlFor={`${id}-msg`} className="sr-only">
          Mensagem
        </label>
        <textarea
          id={`${id}-msg`}
          name="mensagem"
          rows={dados ? 2 : 3}
          maxLength={500}
          value={mensagem}
          onChange={(ev) => setMensagem(ev.target.value)}
          className={`${campoCls} mt-0 resize-none`}
        />
      </div>

      {dados && (
        <div className="space-y-3 animate-[aparecer_0.35s_var(--ease-soft)]">
          <Campo id={`${id}-nome`} rotulo="Nome" erro={e.nome}>
            <input ref={nome} name="nome" autoComplete="name" defaultValue={v.nome} {...a11y(`${id}-nome`, e.nome)} className={campoCls} required />
          </Campo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo id={`${id}-tel`} rotulo="Telefone / WhatsApp" erro={e.telefone}>
              <input
                name="telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(41) 90000-0000"
                defaultValue={v.telefone}
                {...a11y(`${id}-tel`, e.telefone)}
                className={campoCls}
                required
              />
            </Campo>
            <Campo id={`${id}-email`} rotulo="E-mail" erro={e.email}>
              <input name="email" type="email" autoComplete="email" defaultValue={v.email} {...a11y(`${id}-email`, e.email)} className={campoCls} required />
            </Campo>
          </div>
          <Consentimento
            id={`${id}-lgpd`}
            erro={e.consentimento}
            marcado={v.consentimento === "on"}
            texto="Concordo em ser contatado(a) pela DM Consultoria sobre este imóvel"
          />
          <AlertaErro texto={estado.mensagem} />
        </div>
      )}

      {dados ? (
        <BotaoEnviar enviando={enviando} />
      ) : (
        <button
          type="button"
          onClick={() => setDados(true)}
          className="w-full rounded-full bg-ink py-3.5 text-[0.9375rem] font-medium text-white transition-colors duration-300 hover:bg-gold"
        >
          Enviar
        </button>
      )}
    </form>
  );
}
