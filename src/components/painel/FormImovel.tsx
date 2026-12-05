"use client";

import { useActionState, type ReactNode } from "react";
import type { EstadoImovel } from "@/app/painel/acoes";
import type { ImovelPainel } from "@/lib/painel/dados";
import comodidades from "@/data/comodidades.json";

const tipos = ["Apartamento", "Casa", "Sobrado", "Cobertura", "Casa em condomínio", "Terreno", "Comercial"];

const campo =
  "mt-1.5 w-full rounded-[8px] border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] outline-none transition-colors focus:border-ink aria-[invalid=true]:border-red-500";

function Campo({ rotulo, erro, dica, children }: { rotulo: string; erro?: string; dica?: string; children: ReactNode }) {
  return (
    <label className="block text-[0.8125rem] font-medium">
      {rotulo}
      {children}
      {dica && !erro && <span className="mt-1 block text-[0.75rem] font-normal text-graphite">{dica}</span>}
      {erro && <span className="mt-1 block text-[0.75rem] font-normal text-red-700">{erro}</span>}
    </label>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-[12px] border border-line bg-white p-5 md:p-6">
      <legend className="px-1 font-serif text-[1.375rem]">{titulo}</legend>
      <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </fieldset>
  );
}

const preco = (v: number | null) => (v == null ? "" : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));
const val = (v: number | string | null | undefined) => (v == null ? "" : String(v));

export default function FormImovel({
  acao,
  imovel,
  novo = false,
}: {
  acao: (estado: EstadoImovel, dados: FormData) => Promise<EstadoImovel>;
  imovel?: ImovelPainel;
  novo?: boolean;
}) {
  const [estado, enviar, salvando] = useActionState(acao, {});
  const e = estado.erros ?? {};
  const i = imovel;

  return (
    <form action={enviar} className="space-y-6">
      <Bloco titulo="Publicação">
        <Campo rotulo="Situação" dica="Só “Publicado” aparece no site.">
          <select name="status" defaultValue={i?.status ?? "rascunho"} className={campo}>
            <option value="rascunho">Rascunho (não aparece)</option>
            <option value="publicado">Publicado</option>
            <option value="vendido">Vendido (sai do site)</option>
            <option value="alugado">Alugado (sai do site)</option>
          </select>
        </Campo>
        <Campo rotulo="Finalidade">
          <select name="finalidade" defaultValue={i?.finalidade ?? "venda"} className={campo}>
            <option value="venda">Venda</option>
            <option value="aluguel">Locação</option>
          </select>
        </Campo>
        <Campo rotulo="Código" dica={novo ? "Deixe vazio para gerar (DM001, DM002…)." : "O código não muda depois de criado."}>
          <input name="codigo" defaultValue={i?.codigo ?? ""} readOnly={!novo} className={`${campo} ${!novo ? "bg-mist text-graphite" : ""}`} />
        </Campo>
        <div className="grid grid-cols-[auto_1fr] items-end gap-3">
          <label className="flex items-center gap-2 pb-3 text-[0.8125rem] font-medium">
            <input type="checkbox" name="destaque" defaultChecked={i?.destaque} className="size-4 accent-[var(--color-gold)]" />
            Destaque na home
          </label>
          <Campo rotulo="Ordem">
            <input name="ordem_destaque" inputMode="numeric" defaultValue={val(i?.ordem_destaque)} placeholder="1" className={campo} />
          </Campo>
        </div>
      </Bloco>

      <Bloco titulo="Anúncio">
        <div className="sm:col-span-2 lg:col-span-3">
          <Campo rotulo="Título do anúncio" erro={e.titulo}>
            <input
              name="titulo"
              defaultValue={i?.titulo}
              aria-invalid={Boolean(e.titulo)}
              placeholder="Ex.: Apartamento com 3 quartos e vista para o Parque Barigui"
              className={campo}
            />
          </Campo>
        </div>
        <Campo rotulo="Tipo" erro={e.tipo}>
          <select name="tipo" defaultValue={i?.tipo ?? "Apartamento"} aria-invalid={Boolean(e.tipo)} className={campo}>
            {tipos.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Campo>
        <div className="sm:col-span-2 lg:col-span-4">
          <Campo rotulo="Descrição" dica="Cada linha vira um parágrafo no site.">
            <textarea name="descricao" defaultValue={i?.descricao} rows={8} className={`${campo} leading-relaxed`} />
          </Campo>
        </div>
      </Bloco>

      <Bloco titulo="Valores (R$)">
        <Campo rotulo="Preço" dica="Vazio = “Consulte”.">
          <input name="preco" inputMode="decimal" defaultValue={preco(i?.preco ?? null)} placeholder="980.000" className={campo} />
        </Campo>
        <Campo rotulo="Condomínio (mês)">
          <input name="condominio" inputMode="decimal" defaultValue={preco(i?.condominio ?? null)} className={campo} />
        </Campo>
        <Campo rotulo="IPTU (ano)">
          <input name="iptu" inputMode="decimal" defaultValue={preco(i?.iptu ?? null)} className={campo} />
        </Campo>
      </Bloco>

      <Bloco titulo="Localização">
        <Campo rotulo="Bairro" erro={e.bairro}>
          <input name="bairro" defaultValue={i?.bairro} aria-invalid={Boolean(e.bairro)} className={campo} />
        </Campo>
        <Campo rotulo="Cidade">
          <input name="cidade" defaultValue={i?.cidade ?? "Curitiba"} className={campo} />
        </Campo>
        <Campo rotulo="UF">
          <input name="uf" defaultValue={i?.uf ?? "PR"} maxLength={2} className={campo} />
        </Campo>
        <div />
        <Campo rotulo="Latitude (opcional)" dica="No Google Maps: botão direito no local → copie os números.">
          <input name="latitude" inputMode="decimal" defaultValue={val(i?.latitude)} placeholder="-25.4372" className={campo} />
        </Campo>
        <Campo rotulo="Longitude (opcional)" dica="Sem coordenadas, o mapa mostra o bairro.">
          <input name="longitude" inputMode="decimal" defaultValue={val(i?.longitude)} placeholder="-49.2700" className={campo} />
        </Campo>
      </Bloco>

      <Bloco titulo="Características">
        {(
          [
            ["quartos", "Quartos"],
            ["suites", "Suítes"],
            ["banheiros", "Banheiros"],
            ["vagas", "Vagas"],
          ] as const
        ).map(([k, r]) => (
          <Campo key={k} rotulo={r}>
            <input name={k} type="number" min={0} inputMode="numeric" defaultValue={val(i?.[k])} className={campo} />
          </Campo>
        ))}
        <Campo rotulo="Área útil (m²)">
          <input name="area_util" inputMode="decimal" defaultValue={val(i?.area_util)} className={campo} />
        </Campo>
        <Campo rotulo="Área total (m²)">
          <input name="area_total" inputMode="decimal" defaultValue={val(i?.area_total)} className={campo} />
        </Campo>
        <Campo rotulo="Andar (opcional)">
          <input name="andar" defaultValue={i?.andar ?? ""} className={campo} />
        </Campo>
      </Bloco>

      <fieldset className="rounded-[12px] border border-line bg-white p-5 md:p-6">
        <legend className="px-1 font-serif text-[1.375rem]">Comodidades</legend>
        <div className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {comodidades.map((c) => (
            <label key={c} className="flex items-center gap-2 text-[0.875rem]">
              <input type="checkbox" name="comodidades" value={c} defaultChecked={i?.comodidades.includes(c)} className="size-4 accent-[var(--color-gold)]" />
              {c}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur md:mx-0 md:rounded-[12px] md:border">
        <p role="status" aria-live="polite" className="mr-auto text-[0.875rem]">
          {estado.erro && <span className="text-red-700">{estado.erro}</span>}
          {Object.keys(e).length > 0 && <span className="text-red-700">Confira os campos marcados.</span>}
          {estado.salvo && !salvando && <span className="text-emerald-700">Salvo! O site já foi atualizado.</span>}
        </p>
        <button
          type="submit"
          disabled={salvando}
          className="rounded-full bg-ink px-6 py-3 text-[0.9375rem] font-medium text-white transition-colors hover:bg-gold disabled:opacity-60"
        >
          {salvando ? "Salvando…" : novo ? "Criar e adicionar fotos →" : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
