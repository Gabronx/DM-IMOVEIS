/**
 * Textos das páginas (Keystatic) — acessível em /keystatic, só em desenvolvimento.
 * Imóveis, fotos e contatos ficam no painel da consultora (/painel, Supabase).
 *
 * Em desenvolvimento as edições são gravadas direto nos arquivos de /content.
 * Em produção, defina NEXT_PUBLIC_KEYSTATIC_GITHUB_REPO ("usuario/repositorio")
 * para que cada edição vire um commit no GitHub (e o Netlify publique sozinho).
 */
import { config, fields, singleton } from "@keystatic/core";

const repo = process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_REPO as `${string}/${string}` | undefined;

const imagemSite = (label: string, description?: string) =>
  fields.image({ label, description, directory: "public/img/site", publicPath: "/img/site/" });

export default config({
  storage: repo ? { kind: "github", repo } : { kind: "local" },
  locale: "pt-BR",
  ui: {
    brand: { name: "DM Consultoria" },
    navigation: {
      "Páginas": ["home", "sobre", "anuncie"],
      "Avaliações": ["avaliacoes"],
    },
  },

  singletons: {
    /* ------------------------------ HOME ------------------------------ */
    home: singleton({
      label: "Página inicial",
      path: "content/home",
      format: { data: "json" },
      schema: {
        hero: fields.object(
          {
            eyebrow: fields.text({ label: "Texto pequeno acima do título (opcional)" }),
            tituloLinha1: fields.text({ label: "Título — linha 1", validation: { isRequired: true } }),
            tituloLinha2: fields.text({ label: "Título — linha 2 (em itálico)" }),
            tituloLinha3: fields.text({ label: "Título — linha 3" }),
            subtitulo: fields.text({ label: "Frase abaixo do título (opcional)", multiline: true }),
            imagem: imagemSite("Foto de fundo", "Use uma foto horizontal grande (ideal: 2880 px de largura)."),
            imagemCelular: imagemSite(
              "Foto de fundo no celular (opcional)",
              "Versão vertical da mesma foto, para ficar nítida e leve no celular (ideal: 1400 × 2200 px).",
            ),
            imagemAlt: fields.text({
              label: "Descrição da foto (acessibilidade)",
              description: "Descreva o que aparece na foto. Ex.: Varanda ampla com sofá branco e jardim tropical.",
            }),
          },
          { label: "Banner principal" },
        ),
        porQue: fields.object(
          {
            eyebrow: fields.text({ label: "Texto pequeno", defaultValue: "Por que a DM" }),
            titulo: fields.text({ label: "Título" }),
            texto: fields.text({ label: "Texto", multiline: true }),
            diferenciais: fields.array(fields.text({ label: "Diferencial" }), {
              label: "Diferenciais",
              itemLabel: (p) => p.value,
            }),
          },
          { label: "Bloco “Por que a DM”" },
        ),
        servicos: fields.array(
          fields.object({
            titulo: fields.text({ label: "Serviço" }),
            texto: fields.text({ label: "Descrição", multiline: true }),
          }),
          { label: "Serviços", description: "Aparecem na página “A consultoria”.", itemLabel: (p) => p.fields.titulo.value },
        ),
        anuncie: fields.object(
          {
            eyebrow: fields.text({ label: "Texto pequeno", defaultValue: "Para proprietários" }),
            titulo: fields.text({ label: "Título" }),
            texto: fields.text({ label: "Texto", multiline: true }),
          },
          { label: "Chamada “Anuncie seu imóvel”" },
        ),
      },
    }),

    /* ------------------------------ SOBRE ------------------------------ */
    sobre: singleton({
      label: "A consultoria",
      path: "content/sobre",
      format: { data: "json" },
      schema: {
        titulo: fields.text({ label: "Título" }),
        introducao: fields.text({ label: "Introdução", multiline: true }),
        fotoConsultora: imagemSite(
          "Foto da consultora (home)",
          "Aparece no bloco “Por que a DM” da página inicial. PNG com fundo transparente (proporção 4:5).",
        ),
        fotoPaginaSobre: imagemSite(
          "Foto da consultora (página A consultoria)",
          "Aparece no topo desta página. Se ficar vazia, usa a foto da home. PNG com fundo transparente (proporção 4:5).",
        ),
        imagemFaixa: imagemSite(
          "Foto larga abaixo da abertura",
          "Foto de ambiente em largura total, logo abaixo do título da página. Use uma foto horizontal grande (ideal: 2400 px de largura).",
        ),
        tituloHistoria: fields.text({ label: "Título da história" }),
        historia: fields.array(fields.text({ label: "Parágrafo", multiline: true }), {
          label: "História (parágrafos)",
          itemLabel: (p) => p.value.slice(0, 60) + (p.value.length > 60 ? "…" : ""),
        }),
      },
    }),

    /* ------------------------------ ANUNCIE ------------------------------ */
    anuncie: singleton({
      label: "Anuncie seu imóvel",
      path: "content/anuncie",
      format: { data: "json" },
      schema: {
        titulo: fields.text({ label: "Título" }),
        texto: fields.text({ label: "Texto", multiline: true }),
        etapas: fields.array(
          fields.object({
            titulo: fields.text({ label: "Etapa" }),
            texto: fields.text({ label: "Descrição", multiline: true }),
          }),
          { label: "Como funciona (etapas)", itemLabel: (p) => p.fields.titulo.value },
        ),
      },
    }),

    /* ------------------------------ AVALIAÇÕES ------------------------------ */
    avaliacoes: singleton({
      label: "Avaliações",
      path: "content/avaliacoes",
      format: { data: "json" },
      schema: {
        nota: fields.number({
          label: "Nota média (0 a 5)",
          step: 0.1,
          validation: { min: 0, max: 5, isRequired: true },
          defaultValue: 5,
        }),
        total: fields.integer({ label: "Total de avaliações", validation: { min: 0 }, defaultValue: 0 }),
        pessoas: fields.array(
          fields.object({
            nome: fields.text({ label: "Primeiro nome" }),
            foto: fields.image({
              label: "Foto (quadrada)",
              directory: "public/img/avaliacoes",
              publicPath: "/img/avaliacoes/",
            }),
          }),
          {
            label: "Pessoas exibidas (até 4)",
            description: "Aparecem sobrepostas, como “seguidores em comum”. Sem foto, mostramos as iniciais.",
            itemLabel: (p) => p.fields.nome.value,
            validation: { length: { max: 4 } },
          },
        ),
      },
    }),
  },
});
