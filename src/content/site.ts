/**
 * Dados fixos da empresa (nome, contatos, redes) e configuração de endereço/indexação.
 * Textos das páginas, banner, destaques e avaliações ficam no painel (pasta /content).
 *
 * Itens marcados com TODO são provisórios e devem ser validados com a
 * consultora antes de o site ir ao ar.
 */

export const empresa = {
  nome: "DM Consultoria Patrimonial",
  nomeCurto: "DM Consultoria",
  /** Dados do cartão CNPJ, usados nos termos, na privacidade e no rodapé. */
  razaoSocial: "DM Consultoria Imobiliária e de Investimentos Ltda.",
  cnpj: "59.055.538/0001-46",
  consultora: "Deborah Moreira",
  avatarConsultora: "/img/consultora-avatar.jpg",
  creci: "CRECI/PR 50705", // TODO: confirmar se é o CRECI da Deborah (F) ou da empresa (J)
  // TODO: a consultora perguntou se mantém este número no site; aguardando a decisão.
  whatsapp: "5541991626992",
  telefoneExibicao: "(41) 99162-6992",
  email: "dmconsultimobiliaria@gmail.com",
  atendimento: "Sempre com hora marcada",
  endereco: {
    logradouro: "Rua Mario Gomes Cesar, 739",
    bairro: "Pinheirinho",
    cep: null as string | null, // TODO: CEP do escritório
    cidade: "Curitiba",
    uf: "PR",
  },
  redes: [
    { nome: "Instagram", url: "https://www.instagram.com/dmimoveiscuritiba" },
    { nome: "Facebook", url: "https://www.facebook.com/profile.php?id=61575084123868" },
  ],
  usuarioRedes: "@dmimoveiscuritiba",
  siteUrl: urlDoSite(),
};

/**
 * Endereço público do site, usado em links absolutos (Open Graph, sitemap, dados estruturados).
 * 1. NEXT_PUBLIC_SITE_URL, quando o domínio final estiver definido (TODO: domínio final);
 * 2. URL, que o Netlify preenche sozinho com o endereço do site publicado;
 * 3. localhost, em desenvolvimento.
 */
function urlDoSite() {
  const url = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

/**
 * O site só pede para ser indexado pelo Google quando NEXT_PUBLIC_INDEXAR=true.
 * Enquanto for uma versão de apresentação, fica fora das buscas (evita concorrer com o site atual).
 */
export const indexar = process.env.NEXT_PUBLIC_INDEXAR === "true";

export const navegacao = [
  { href: "/comprar", rotulo: "Comprar" },
  { href: "/alugar", rotulo: "Alugar" },
  { href: "/anuncie", rotulo: "Anuncie seu imóvel" },
  { href: "/sobre", rotulo: "A consultoria" },
  { href: "/contato", rotulo: "Contato" },
];

export function linkWhatsApp(mensagem: string) {
  return `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

/**
 * Textos das páginas, banner, destaques e avaliações agora são editados no
 * painel (/keystatic) e ficam em /content. Ver src/lib/conteudo.ts.
 */

/** Tipos oferecidos no formulário "Anuncie seu imóvel". */
export const tiposAnuncio = ["Apartamento", "Casa", "Sobrado", "Cobertura", "Terreno", "Comercial", "Outro"];
