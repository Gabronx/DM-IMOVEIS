import { empresa } from "./site";

/**
 * Equipe exibida na página inicial do painel administrativo.
 *
 * Para incluir uma pessoa, preencha (ou copie) um item da lista. Campos:
 * - nome / cargo: texto livre;
 * - foto: caminho em /public (ex.: "/img/equipe/nome.jpg") ou null para mostrar as iniciais;
 * - redes: linkedin (URL do perfil) e whatsapp (DDI+DDD, só números); deixe de fora o que não existir.
 *
 * Itens com nome null aparecem como vaga em aberto ("Parceira a definir").
 */

export type MembroEquipe = {
  nome: string | null;
  cargo: string;
  foto: string | null;
  redes: { linkedin?: string; whatsapp?: string };
};

export const equipe: MembroEquipe[] = [
  {
    nome: empresa.consultora,
    cargo: "Fundadora · Consultora imobiliária",
    foto: empresa.avatarConsultora,
    redes: {
      linkedin: "https://www.linkedin.com/in/deborah-moreira-66857932",
      whatsapp: empresa.whatsapp,
    },
  },
  {
    // Sem foto: o painel mostra a inicial "N".
    nome: "Nicole",
    cargo: "Consultora Imobiliária",
    foto: null,
    redes: { whatsapp: "5541991948661" },
  },
];
