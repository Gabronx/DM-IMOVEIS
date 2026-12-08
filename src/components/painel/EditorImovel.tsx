"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import type { EstadoImovel } from "@/app/painel/acoes";
import type { ImovelPainel, StatusImovel } from "@/lib/painel/dados";
import { IconArea, IconBanheiro, IconQuarto, IconSuite, IconVaga } from "@/components/ui/Icons";
import comodidades from "@/data/comodidades.json";

const tipos = ["Apartamento", "Casa", "Sobrado", "Cobertura", "Casa em condomínio", "Terreno", "Comercial"];

/**
 * Campos "invisíveis": parecem o texto do site e só mostram a borda ao passar o mouse ou editar.
 * Assim a consultora edita exatamente o que o visitante vai ver.
 */
const editavel =
  "w-full rounded-[8px] bg-transparent outline-none transition-colors duration-300 placeholder:text-ink/25 hover:bg-ink/[0.04] focus:bg-gold-soft/45 aria-[invalid=true]:bg-red-50";

const moeda = (v: number | null) => (v == null ? "" : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));
const txt = (v: number | string | null | undefined) => (v == null ? "" : String(v));

function Erro({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-[0.8125rem] text-red-700">{msg}</p> : null;
}

function Secao({ titulo, dica, children }: { titulo: string; dica?: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-serif text-[1.625rem] leading-tight">{titulo}</h2>
      {dica && <p className="mt-1 text-[0.8125rem] text-graphite">{dica}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function EditorImovel({
  imovel: i,
  acao,
}: {
  imovel: ImovelPainel;
  acao: (estado: EstadoImovel, dados: FormData) => Promise<EstadoImovel>;
}) {
  const [estado, enviar, salvando] = useActionState(acao, {});
  const [finalidade, setFinalidade] = useState(i.finalidade);
  const [status, setStatus] = useState<StatusImovel>(i.status);
  const [sujo, setSujo] = useState(false);
  const e = estado.erros ?? {};
  const venda = finalidade === "venda";
  const encerrado: StatusImovel = venda ? "vendido" : "alugado";

  // Depois de salvar com sucesso, a página deixa de estar "com alterações"
  const [ultimoEstado, setUltimoEstado] = useState(estado);
  if (estado !== ultimoEstado) {
    setUltimoEstado(estado);
    if (estado.salvo) setSujo(false);
  }

  // Avisa antes de sair da página com alterações não salvas
  useEffect(() => {
    if (!sujo) return;
    const aviso = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [sujo]);

  const caracteristicas = [
    { nome: "quartos", rotulo: "Quartos", Icone: IconQuarto, valor: i.quartos },
    { nome: "suites", rotulo: "Suítes", Icone: IconSuite, valor: i.suites },
    { nome: "banheiros", rotulo: "Banheiros", Icone: IconBanheiro, valor: i.banheiros },
    { nome: "vagas", rotulo: "Vagas", Icone: IconVaga, valor: i.vagas },
    { nome: "area_util", rotulo: "Área útil (m²)", Icone: IconArea, valor: i.area_util },
    { nome: "area_total", rotulo: "Área total (m²)", Icone: IconArea, valor: i.area_total },
  ] as const;

  const opcoesStatus: { valor: StatusImovel; rotulo: string; nota: string }[] = [
    { valor: "rascunho", rotulo: "Rascunho", nota: "Só você vê" },
    { valor: "publicado", rotulo: "No site", nota: "Visível para todos" },
    { valor: encerrado, rotulo: venda ? "Vendido" : "Alugado", nota: "Sai do site" },
  ];

  const botaoSalvar = (extra = "") => (
    <button
      type="submit"
      disabled={salvando}
      className={`rounded-full bg-ink px-6 py-3.5 text-[0.9375rem] font-medium text-white transition-colors hover:bg-gold disabled:opacity-60 ${extra}`}
    >
      {salvando ? "Salvando…" : status === "publicado" && i.status !== "publicado" ? "Salvar e publicar" : "Salvar alterações"}
    </button>
  );

  const mensagem = estado.erro ? (
    <span className="text-red-700">{estado.erro}</span>
  ) : Object.keys(e).length ? (
    <span className="text-red-700">Confira os campos marcados em vermelho.</span>
  ) : sujo ? (
    <span className="text-graphite">Alterações não salvas</span>
  ) : estado.salvo ? (
    <span className="text-emerald-700">Salvo! O site já foi atualizado.</span>
  ) : null;

  return (
    <form
      action={enviar}
      onChange={() => setSujo(true)}
      onKeyDown={(ev) => {
        // Ctrl/Cmd + S salva
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s") {
          ev.preventDefault();
          ev.currentTarget.requestSubmit();
        }
      }}
      className="mt-8 grid grid-cols-1 gap-12 md:mt-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_24rem]"
    >
      {/* ================= Conteúdo (igual à página do imóvel) ================= */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <select name="tipo" defaultValue={i.tipo} aria-label="Tipo do imóvel" className={`eyebrow w-auto cursor-pointer px-1 py-0.5 text-gold ${editavel}`}>
            {tipos.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <span className="eyebrow text-gold" aria-hidden>
            ·
          </span>
          <select
            name="finalidade"
            value={finalidade}
            onChange={(ev) => setFinalidade(ev.target.value as "venda" | "aluguel")}
            aria-label="Finalidade"
            className={`eyebrow w-auto cursor-pointer px-1 py-0.5 text-gold ${editavel}`}
          >
            <option value="venda">Venda</option>
            <option value="aluguel">Locação</option>
          </select>
        </div>

        <textarea
          name="titulo"
          defaultValue={i.titulo}
          rows={1}
          placeholder="Escreva o título do anúncio"
          aria-label="Título do anúncio"
          aria-invalid={Boolean(e.titulo)}
          onKeyDown={(ev) => ev.key === "Enter" && ev.preventDefault()}
          className={`mt-3 field-sizing-content max-w-[22ch] resize-none px-1.5 py-1 font-serif text-[1.875rem] leading-[1.08] text-balance md:text-[2.75rem] ${editavel}`}
        />
        <Erro msg={e.titulo} />

        <div className="mt-2 flex flex-wrap items-center gap-1 text-[1rem] text-graphite">
          <input name="bairro" defaultValue={i.bairro} placeholder="Bairro" aria-label="Bairro" aria-invalid={Boolean(e.bairro)} className={`w-40 px-1.5 py-0.5 ${editavel}`} />
          <span>,</span>
          <input name="cidade" defaultValue={i.cidade} placeholder="Cidade" aria-label="Cidade" className={`w-36 px-1.5 py-0.5 ${editavel}`} />
          <span>/</span>
          <input name="uf" defaultValue={i.uf} maxLength={2} aria-label="Estado (UF)" className={`w-12 px-1.5 py-0.5 uppercase ${editavel}`} />
          <span className="px-1.5">· Cód. {i.codigo}</span>
        </div>
        <Erro msg={e.bairro} />

        {/* Características: mesmos ícones e números do site */}
        <section aria-label="Características" className="mt-10 rounded-[16px] bg-white px-6 py-7 md:px-8">
          <div className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3">
            {caracteristicas.map(({ nome, rotulo, Icone, valor }) => (
              <label key={nome} className="grid cursor-text grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4">
                <Icone className="row-span-2 size-7 text-gold" aria-hidden />
                <input
                  name={nome}
                  inputMode="decimal"
                  defaultValue={txt(valor)}
                  placeholder="—"
                  className={`w-24 px-1 py-0.5 text-[1.25rem] font-medium leading-none ${editavel}`}
                />
                <span className="mt-1 px-1 text-[0.8125rem] text-graphite">{rotulo}</span>
              </label>
            ))}
          </div>
        </section>

        <Secao titulo="Sobre o imóvel" dica="Cada linha vira um parágrafo. Linhas começando com “- ” viram lista.">
          <textarea
            name="descricao"
            defaultValue={i.descricao}
            placeholder="Conte o que torna este imóvel especial: localização, acabamentos, vista, lazer do condomínio…"
            className={`field-sizing-content min-h-48 max-w-[68ch] resize-none px-2 py-1.5 text-[1.0625rem] leading-[1.75] text-ink/85 ${editavel}`}
          />
        </Secao>

        <Secao titulo="Comodidades" dica="Toque para marcar o que o imóvel tem.">
          <ul className="flex flex-wrap gap-2">
            {comodidades.map((c) => (
              <li key={c}>
                <label className="group cursor-pointer">
                  <input type="checkbox" name="comodidades" value={c} defaultChecked={i.comodidades.includes(c)} className="peer sr-only" />
                  <span className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[0.875rem] text-graphite transition-colors hover:text-ink peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-gold">
                    <svg viewBox="0 0 24 24" className="hidden size-3.5 text-gold-deep group-has-[:checked]:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                    {c}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Secao>

        <Secao
          titulo="Localização"
          dica="Opcional. No Google Maps, clique com o botão direito no local e copie os dois números. Sem eles, o mapa mostra o bairro."
        >
          <div className="flex flex-wrap gap-6">
            <label className="text-[0.8125rem] text-graphite">
              Latitude
              <input name="latitude" inputMode="decimal" defaultValue={txt(i.latitude)} placeholder="-25.4372" className={`mt-1 block w-44 px-2 py-1.5 text-[1rem] text-ink ${editavel} bg-white`} />
            </label>
            <label className="text-[0.8125rem] text-graphite">
              Longitude
              <input name="longitude" inputMode="decimal" defaultValue={txt(i.longitude)} placeholder="-49.2700" className={`mt-1 block w-44 px-2 py-1.5 text-[1rem] text-ink ${editavel} bg-white`} />
            </label>
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(`${i.bairro || ""} ${i.cidade} ${i.uf}`.trim())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline self-end pb-2 text-[0.875rem]"
            >
              Abrir o Google Maps ↗
            </a>
          </div>
        </Secao>
      </div>

      {/* ================= Card lateral (igual ao do site) + publicação ================= */}
      <aside className="lg:order-none">
        <div className="space-y-5 lg:sticky lg:top-24">
          <div className="rounded-[16px] bg-white p-7">
            <p className="text-[0.75rem] uppercase tracking-[0.12em] text-graphite">{venda ? "Valor de venda" : "Aluguel"}</p>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-[1.5rem] font-medium text-graphite">R$</span>
              <input
                name="preco"
                inputMode="decimal"
                defaultValue={moeda(i.preco)}
                placeholder="Consulte"
                aria-label={venda ? "Valor de venda" : "Valor do aluguel"}
                className={`min-w-0 flex-1 px-1 text-[2.125rem] font-medium leading-tight tracking-tight ${editavel}`}
              />
            </div>
            <dl className="mt-5 rounded-[12px] bg-mist/60 px-3 py-1 text-[0.9375rem]">
              {(
                [
                  ["condominio", "Condomínio (mês)", moeda(i.condominio)],
                  ["iptu", "IPTU (ano)", moeda(i.iptu)],
                  ["andar", "Andar", i.andar ?? ""],
                ] as const
              ).map(([nome, rotulo, valor]) => (
                <div key={nome} className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-graphite">{rotulo}</dt>
                  <dd>
                    <input
                      name={nome}
                      inputMode={nome === "andar" ? "text" : "decimal"}
                      defaultValue={valor}
                      placeholder="—"
                      aria-label={rotulo}
                      className={`w-32 px-1.5 py-1 text-right ${editavel}`}
                    />
                  </dd>
                </div>
              ))}
              <div className="flex justify-between py-3">
                <dt className="text-graphite">Código</dt>
                <dd>{i.codigo}</dd>
              </div>
            </dl>
          </div>

          {/* Publicação */}
          <fieldset className="rounded-[16px] bg-white p-5">
            <legend className="sr-only">Situação no site</legend>
            <p className="text-[0.75rem] uppercase tracking-[0.12em] text-graphite">Situação</p>
            <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-mist p-1">
              {opcoesStatus.map((o) => (
                <label key={o.valor} className="cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value={o.valor}
                    checked={status === o.valor}
                    onChange={() => setStatus(o.valor)}
                    className="peer sr-only"
                  />
                  <span className="block rounded-full py-2 text-center text-[0.8125rem] text-graphite transition-colors peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-gold">
                    {o.rotulo}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-center text-[0.75rem] text-graphite">{opcoesStatus.find((o) => o.valor === status)?.nota}</p>

            <div className="mt-6 flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-3 text-[0.9375rem]">
                <input type="checkbox" name="destaque" defaultChecked={i.destaque} className="peer sr-only" />
                <span className="relative h-6 w-11 rounded-full bg-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-gold peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-gold" />
                Destaque na home
              </label>
              <label className="flex items-center gap-2 text-[0.8125rem] text-graphite">
                Posição
                <input name="ordem_destaque" inputMode="numeric" defaultValue={txt(i.ordem_destaque)} placeholder="—" className="w-12 rounded-[8px] bg-mist px-2 py-1 text-center text-ink outline-none transition-colors focus:bg-gold-soft/60" />
              </label>
            </div>

            <div className="mt-5 hidden flex-col gap-2 lg:flex">
              {botaoSalvar("w-full")}
              <p role="status" aria-live="polite" className="min-h-5 text-center text-[0.8125rem]">
                {mensagem}
              </p>
            </div>
          </fieldset>

          {i.status === "publicado" && (
            <Link href={`/imovel/${i.slug}`} target="_blank" className="hidden text-center text-[0.875rem] underline underline-offset-4 lg:block">
              Ver como está no site ↗
            </Link>
          )}
        </div>
      </aside>

      {/* Barra de salvar no celular */}
      <div className="sticky bottom-0 z-30 -mx-4 flex items-center gap-3 bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
        <p role="status" aria-live="polite" className="flex-1 text-[0.8125rem]">
          {mensagem}
        </p>
        {botaoSalvar()}
      </div>
    </form>
  );
}
