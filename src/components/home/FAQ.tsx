import { IconSeta } from "@/components/ui/Icons";
import { empresa } from "@/content/site";
import { jsonLd as serializarJsonLd } from "@/lib/jsonld";

/**
 * Perguntas frequentes da home. Acordeão nativo (<details>/<summary>): abre sem JavaScript,
 * a seta gira ao abrir. As mesmas perguntas e respostas alimentam o schema FAQPage, então o
 * que o Google/IA lê é exatamente o que aparece na tela (regra do Google para rich results).
 *
 * Usa só "DM" (sem "DM Consultoria Patrimonial") para não confundir o leitor. Dados factuais
 * (CRECI, CNPJ, cidade) vêm de `empresa`, para não saírem do lugar.
 */
const perguntas: { p: string; r: string }[] = [
  {
    p: "O que é a DM?",
    r: `A DM é uma consultoria patrimonial imobiliária em ${empresa.endereco.cidade}, conduzida pela consultora ${empresa.consultora} (${empresa.creci}). Mais do que intermediar a compra e a venda, a DM acompanha cada cliente de perto, do primeiro contato à escritura, com uma seleção criteriosa de imóveis e um atendimento próximo e transparente.`,
  },
  {
    p: "O que é uma consultoria patrimonial imobiliária?",
    r: "É um atendimento que vai além do corretor tradicional: além de encontrar ou vender o imóvel, a consultoria ajuda você a decidir pensando no seu patrimônio como um todo — localização, potencial de valorização, documentação e o momento certo de comprar ou vender. O foco é o seu interesse de longo prazo, não apenas fechar um negócio.",
  },
  {
    p: "A DM tem CRECI? É uma empresa regularizada?",
    r: `Sim. A DM atua com registro profissional ${empresa.creci} e é uma empresa devidamente regularizada, com CNPJ ativo. Toda negociação é conduzida dentro da lei, com responsabilidade e transparência.`,
  },
  {
    p: "Em quais cidades e bairros a DM atua?",
    r: `A DM atua em ${empresa.endereco.cidade} e na região metropolitana, em diversos bairros. Como a carteira muda com frequência, a forma mais atual de ver onde há imóveis disponíveis é pela busca do site, que também permite explorar por bairro.`,
  },
  {
    p: "Como encontro imóveis pela DM?",
    r: "Na página “Comprar” você filtra os imóveis por bairro, cidade, número de quartos, vagas, faixa de preço e área — e também pode explorar por bairro na página inicial. Gostou de algum? É só falar com a consultora pelo WhatsApp, direto na página do imóvel.",
  },
  {
    p: "Como agendo uma visita a um imóvel?",
    r: "As visitas são sempre com hora marcada. Na página do imóvel você fala direto com a consultora pelo WhatsApp (ou pelo formulário) e combina o melhor horário para conhecer o imóvel pessoalmente.",
  },
  {
    p: "Os imóveis anunciados no site estão todos disponíveis?",
    r: "Sim. O site é mantido atualizado pela própria consultora: imóveis vendidos saem do ar e os reservados aparecem com o selo “Reservado”. Assim, o que você vê está realmente disponível — ou claramente marcado como reservado.",
  },
  {
    p: "Como anuncio meu imóvel para vender com a DM?",
    r: "Na página “Anuncie seu imóvel” você conta os detalhes do seu imóvel pelo formulário, ou chama a consultora no WhatsApp. A partir daí, a DM avalia o imóvel e conduz a venda com você, do anúncio ao fechamento.",
  },
];

export default function FAQ({ className = "" }: { className?: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: perguntas.map(({ p, r }) => ({
      "@type": "Question",
      name: p,
      acceptedAnswer: { "@type": "Answer", text: r },
    })),
  };

  return (
    <section aria-labelledby="faq-titulo" className={className}>
      <div data-reveal className="max-w-2xl">
        <p className="eyebrow text-gold">Perguntas frequentes</p>
        <h2 id="faq-titulo" className="mt-3 font-serif text-[2.5rem] leading-[1.05] md:text-[3.5rem]">
          Ainda com dúvidas?
        </h2>
      </div>

      <div data-reveal className="mt-10 border-t border-line md:mt-12">
        {perguntas.map(({ p, r }) => (
          <details key={p} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
              <span className="font-serif text-[1.375rem] leading-snug transition-colors duration-300 group-hover:text-gold md:text-[1.625rem]">
                {p}
              </span>
              <IconSeta
                aria-hidden
                className="size-5 shrink-0 rotate-90 text-gold transition-transform duration-300 group-open:-rotate-90"
              />
            </summary>
            <p className="max-w-[72ch] pb-6 text-[1.0625rem] leading-[1.75] text-graphite">{r}</p>
          </details>
        ))}
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializarJsonLd(schema) }} />
    </section>
  );
}
