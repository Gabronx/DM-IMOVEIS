"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { alterarStatus, alternarDestaque, novoRascunho } from "@/app/painel/acoes";
import type { ImovelPainel, Lead, StatusImovel } from "@/lib/painel/dados";
import { pegarRecado } from "@/lib/painel/recado";
import CardPainel, { statusInfo, type AcaoCard } from "./CardPainel";
import AvisoPainel from "./AvisoPainel";

type Filtro = "todos" | "no-site" | "reservados" | "rascunho" | "vendidos";

const filtros: { id: Filtro; rotulo: string; teste: (i: ImovelPainel) => boolean }[] = [
  { id: "todos", rotulo: "Todos", teste: () => true },
  { id: "no-site", rotulo: "No site", teste: (i) => i.status === "publicado" },
  { id: "reservados", rotulo: "Reservados", teste: (i) => i.status === "reservado" },
  { id: "rascunho", rotulo: "Rascunhos", teste: (i) => i.status === "rascunho" },
  { id: "vendidos", rotulo: "Vendidos", teste: (i) => i.status === "vendido" },
];

const POR_LINHA = 4;

/* ------------------------------------------------------------------ Pendências ---- */

type Pendencia = { imovel: ImovelPainel; texto: string; peso: number };

function pendenciasDe(i: ImovelPainel, agora: number): Pendencia[] {
  const lista: Pendencia[] = [];
  const dias = (agora - new Date(i.atualizado_em).getTime()) / 86_400_000;
  if (i.status === "rascunho") {
    const faltam = [!i.titulo && "título", !i.bairro && "bairro", i.fotos.length === 0 && "fotos"].filter(Boolean);
    if (faltam.length) lista.push({ imovel: i, texto: `Rascunho sem ${faltam.join(", ")}`, peso: 3 });
    else lista.push({ imovel: i, texto: dias > 7 ? `Pronto para publicar há ${Math.floor(dias)} dias` : "Pronto para publicar", peso: 2 });
  }
  if (i.status === "publicado") {
    const semLegenda = i.fotos.filter((f) => !f.legenda).length;
    if (i.preco == null) lista.push({ imovel: i, texto: "Sem preço (aparece “Consulte”)", peso: 2 });
    if (i.latitude == null) lista.push({ imovel: i, texto: "Sem localização no mapa", peso: 1 });
    if (semLegenda > 0) lista.push({ imovel: i, texto: `${semLegenda} ${semLegenda === 1 ? "foto sem legenda" : "fotos sem legenda"}`, peso: 1 });
  }
  return lista;
}

/* ---------------------------------------------------------------- Novo imóvel ---- */

function BotaoNovo() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex w-full items-center gap-5 rounded-[20px] bg-white px-5 py-5 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-70 md:px-8 md:py-7"
    >
      <span className="circulo-dourado flex size-14 shrink-0 items-center justify-center rounded-full bg-ink text-[1.75rem] font-light leading-none text-white md:size-16">
        {pending ? <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : "+"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-[1.375rem] leading-tight md:text-[1.625rem]">
          {pending ? "Abrindo o novo imóvel…" : "Cadastrar novo imóvel"}
        </span>
        <span className="mt-1 block text-[0.9375rem] text-graphite">
          Comece pelas fotos. O resto você preenche do jeito que vai aparecer no site.
        </span>
      </span>
      <span aria-hidden className="hidden text-[1.5rem] text-gold transition-transform duration-500 group-hover:translate-x-1 sm:block">
        →
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------- Painel ---- */

export default function Dashboard({
  imoveis,
  contatos,
  naoLidos,
  saudacao,
  agora,
}: {
  imoveis: ImovelPainel[];
  contatos: Lead[];
  naoLidos: number;
  saudacao: string;
  /** Momento da renderização no servidor (para calcular "parado há X dias"). */
  agora: number;
}) {
  const [lista, aplicar] = useOptimistic(imoveis, (atual, m: { id: string; status?: StatusImovel; destaque?: boolean }) =>
    atual.map((i) => (i.id === m.id ? { ...i, ...(m.status && { status: m.status }), ...(m.destaque !== undefined && { destaque: m.destaque }) } : i)),
  );
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [todos, setTodos] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; desfazer?: () => void; erro?: boolean } | null>(null);
  const [, iniciar] = useTransition();
  const router = useRouter();

  // O Next guarda esta página (com o estado) ao abrir outra: sem limpar, o aviso antigo reaparecia na volta,
  // ex.: "marcado como vendido" logo depois de excluir o imóvel no editor.
  useLayoutEffect(() => () => setAviso(null), []);
  // Ao voltar, mostra o recado da outra página. O timer evita que a montagem dupla do modo de desenvolvimento o consuma.
  useEffect(() => {
    const t = setTimeout(() => {
      const recado = pegarRecado();
      setAviso(recado ? { texto: recado } : null);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const contagem = (f: Filtro) => lista.filter(filtros.find((x) => x.id === f)!.teste).length;

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const teste = filtros.find((f) => f.id === filtro)!.teste;
    return lista.filter((i) => teste(i) && (!q || [i.codigo, i.titulo, i.bairro, i.cidade, i.tipo].some((t) => t.toLowerCase().includes(q))));
  }, [lista, filtro, busca]);

  const filtrando = filtro !== "todos" || busca.trim() !== "";
  const mostrados = todos || filtrando ? visiveis : visiveis.slice(0, POR_LINHA);

  const pendencias = useMemo(
    () => lista.flatMap((i) => pendenciasDe(i, agora)).sort((a, b) => b.peso - a.peso).slice(0, 5),
    [lista, agora],
  );

  function executar(i: ImovelPainel, acao: AcaoCard) {
    setOcupado(i.id);
    iniciar(async () => {
      if (acao.tipo === "status") {
        const anterior = i.status;
        aplicar({ id: i.id, status: acao.status });
        const r = await alterarStatus(i.id, acao.status);
        if ("erro" in r && r.erro) {
          setAviso({ texto: r.erro, erro: true });
        } else {
          const msg =
            acao.status === "publicado"
              ? `${i.codigo} está no site.`
              : acao.status === "reservado"
                ? `${i.codigo} reservado: continua no site com o selo “Reservado”.`
                : `${i.codigo} marcado como ${statusInfo[acao.status].rotulo.toLowerCase()} e retirado do site.`;
          setAviso({
            texto: msg,
            desfazer: () => executar({ ...i, status: acao.status }, { tipo: "status", status: anterior }),
          });
        }
      } else {
        aplicar({ id: i.id, destaque: acao.valor });
        const r = await alternarDestaque(i.id, acao.valor);
        setAviso(
          "erro" in r && r.erro
            ? { texto: r.erro, erro: true }
            : { texto: acao.valor ? `${i.codigo} aparece nos destaques da página inicial.` : `${i.codigo} saiu dos destaques.` },
        );
      }
      setOcupado(null);
    });
  }

  const resumo = [
    { id: "no-site" as Filtro, rotulo: "No site", valor: contagem("no-site"), nota: "imóveis publicados" },
    { id: "rascunho" as Filtro, rotulo: "Rascunhos", valor: contagem("rascunho"), nota: "ainda não aparecem" },
    { id: "reservados" as Filtro, rotulo: "Reservados", valor: contagem("reservados"), nota: "em negociação" },
    { id: "vendidos" as Filtro, rotulo: "Vendidos", valor: contagem("vendidos"), nota: "fora do site" },
  ];

  return (
    <>
      {/* ---------- Abertura ----------
          Lado a lado só a partir de 80rem, quando a saudação e os 5 quadros de mesma largura cabem; antes disso, os quadros descem. */}
      <section className="flex flex-col gap-8 min-[80rem]:flex-row min-[80rem]:items-end min-[80rem]:justify-between min-[80rem]:gap-6">
        <div className="shrink-0">
          <p className="eyebrow text-gold">Painel administrativo</p>
          <h1 className="mt-3 font-serif text-[2.125rem] leading-[1.05] sm:whitespace-nowrap md:text-[2.75rem]">{saudacao}</h1>
        </div>

        {/* Resumo: cada número filtra a lista abaixo. No computador as 5 colunas têm a mesma largura: com o quadro
            dimensionado pelo conteúdo, "1fr" iguala todas à do texto mais longo, sem quebrar linha. */}
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(5,1fr)] lg:whitespace-nowrap">
          {resumo.map((r) => (
            <div key={r.id} className="overflow-hidden rounded-[16px]">
              <button
                type="button"
                onClick={() => {
                  setFiltro(filtro === r.id ? "todos" : r.id);
                  document.getElementById("seus-imoveis")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                aria-pressed={filtro === r.id}
                className={`flex h-full w-full flex-col items-start px-5 py-4 text-left xl:px-4 transition-colors duration-300 ${filtro === r.id ? "bg-gold-soft" : "bg-white hover:bg-gold-soft/40"}`}
              >
                <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-graphite">{r.rotulo}</dt>
                <dd className="mt-1 font-serif text-[1.875rem] leading-none [font-variant-numeric:lining-nums]">{r.valor}</dd>
                <dd className="mt-1 text-[0.75rem] text-graphite">{r.nota}</dd>
              </button>
            </div>
          ))}
          <div className="col-span-2 overflow-hidden rounded-[16px] sm:col-span-1">
            <Link href="/painel/contatos" className="flex h-full flex-col items-start bg-white px-5 py-4 transition-colors xl:px-4 duration-300 hover:bg-gold-soft/40">
              <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-graphite">Contatos novos</dt>
              <dd className={`mt-1 font-serif text-[1.875rem] leading-none [font-variant-numeric:lining-nums] ${naoLidos ? "text-gold" : ""}`}>
                {naoLidos}
              </dd>
              <dd className="mt-1 text-[0.75rem] text-graphite">{naoLidos ? "aguardando resposta" : "tudo respondido"}</dd>
            </Link>
          </div>
        </dl>
      </section>

      {/* ---------- Novo imóvel ---------- */}
      <form
        action={async () => {
          const { destino } = await novoRascunho();
          router.push(destino);
        }}
        className="mt-10 md:mt-12"
      >
        <BotaoNovo />
      </form>

      {/* ---------- Imóveis ---------- */}
      <section id="seus-imoveis" aria-labelledby="titulo-imoveis" className="mt-14 scroll-mt-24 md:mt-16">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id="titulo-imoveis" className="font-serif text-[1.625rem] leading-tight">
            Seus imóveis <span className="text-graphite">({lista.length})</span>
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
              {filtros.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltro(f.id)}
                  aria-pressed={filtro === f.id}
                  className={`rounded-full px-3.5 py-1.5 text-[0.8125rem] transition-colors ${
                    filtro === f.id ? "bg-ink text-white" : "bg-white text-graphite hover:text-ink"
                  }`}
                >
                  {f.rotulo}
                  {f.id !== "todos" && <span className="ml-1 opacity-60">{contagem(f.id)}</span>}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar código, título ou bairro"
              aria-label="Buscar imóveis"
              className="w-full rounded-full bg-white px-4 py-2 text-[0.875rem] outline-none transition-colors placeholder:text-graphite/70 focus:bg-gold-soft/50 sm:w-64"
            />
          </div>
        </div>

        {mostrados.length === 0 ? (
          <p className="mt-8 rounded-[20px] bg-white px-6 py-14 text-center text-graphite">
            {lista.length === 0 ? "Nenhum imóvel ainda. Comece pelo botão “Cadastrar novo imóvel”." : "Nenhum imóvel encontrado com esse filtro."}
          </p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
            {mostrados.map((i) => (
              <li key={i.id}>
                <CardPainel imovel={i} ocupado={ocupado === i.id} onAcao={(a) => executar(i, a)} />
              </li>
            ))}
          </ul>
        )}

        {!filtrando && visiveis.length > POR_LINHA && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setTodos((v) => !v)}
              className="rounded-full bg-white px-6 py-3 text-[0.9375rem] transition-colors duration-300 hover:bg-ink hover:text-white"
            >
              {todos ? "Mostrar menos" : `Ver todos os ${visiveis.length} imóveis`}
            </button>
          </div>
        )}
      </section>

      {/* ---------- Atenção + contatos ---------- */}
      <div className="mt-16 grid grid-cols-1 gap-4 md:mt-20 lg:grid-cols-2">
        <section aria-labelledby="titulo-atencao" className="rounded-[20px] bg-white p-6 md:p-8">
          <p className="eyebrow text-gold">Para deixar redondo</p>
          <h2 id="titulo-atencao" className="mt-2 font-serif text-[1.375rem] leading-tight">
            Precisa de atenção
          </h2>
          {pendencias.length === 0 ? (
            <p className="mt-5 text-graphite">Tudo em ordem: todos os imóveis estão completos. ✨</p>
          ) : (
            <ul className="-mx-3 mt-4 space-y-0.5">
              {pendencias.map((p, n) => (
                <li key={`${p.imovel.id}-${n}`}>
                  <Link href={`/painel/imoveis/${p.imovel.id}`} className="group flex items-center gap-4 rounded-[12px] px-3 py-2.5 transition-colors hover:bg-mist/70">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-mist">
                      {p.imovel.fotos[0] && (
                        <Image
                          src={p.imovel.fotos[0].url}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.1]"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[0.9375rem] font-medium leading-snug sm:line-clamp-1">
                        {p.imovel.codigo} · {p.imovel.titulo || "Sem título"}
                      </span>
                      <span className="block text-[0.8125rem] text-graphite">{p.texto}</span>
                    </span>
                    <span className="shrink-0 text-[0.8125rem] text-gold-deep transition-transform duration-500 group-hover:translate-x-1">
                      <span className="hidden sm:inline">Resolver </span>→
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="titulo-contatos" className="rounded-[20px] bg-white p-6 md:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="eyebrow text-gold">Pelo site</p>
              <h2 id="titulo-contatos" className="mt-2 font-serif text-[1.375rem] leading-tight">
                Últimos contatos
              </h2>
            </div>
            <Link href="/painel/contatos" className="link-underline shrink-0 text-[0.875rem]">
              Ver todos
            </Link>
          </div>
          {contatos.length === 0 ? (
            <p className="mt-5 text-graphite">Nenhum contato ainda. Eles aparecem aqui assim que alguém preencher um formulário do site.</p>
          ) : (
            <ul className="-mx-3 mt-4 space-y-0.5">
              {contatos.map((c) => (
                <li key={c.id} className="flex items-center gap-4 rounded-[12px] px-3 py-2.5 transition-colors hover:bg-mist/70">
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold ${
                      c.lido ? "bg-mist text-graphite" : "bg-gold text-white"
                    }`}
                    aria-hidden
                  >
                    {c.nome.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2 text-[0.9375rem] font-medium">
                      <span className="truncate">{c.nome}</span>
                      {!c.lido && <span className="shrink-0 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-gold">Novo</span>}
                    </span>
                    <span className="block truncate text-[0.8125rem] text-graphite">
                      {c.imovel_codigo ? `Interesse no ${c.imovel_codigo}` : c.origem === "anuncie" ? "Quer anunciar um imóvel" : "Contato pelo site"}
                      {" · "}
                      {new Date(c.criado_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                    </span>
                  </span>
                  <a
                    href={`https://wa.me/${c.telefone.replace(/\D/g, "").replace(/^(?!55)/, "55")}?text=${encodeURIComponent(`Olá, ${c.nome.split(" ")[0]}! Aqui é a Deborah, da DM Consultoria.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 rounded-full bg-mist px-3 py-1.5 text-[0.8125rem] transition-colors duration-300 hover:bg-ink hover:text-white"
                  >
                    WhatsApp
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- Aviso (com desfazer) ---------- */}
      {aviso && <AvisoPainel texto={aviso.texto} erro={aviso.erro} desfazer={aviso.desfazer} aoFechar={() => setAviso(null)} />}
    </>
  );
}
