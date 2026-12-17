import type { NextConfig } from "next";

/**
 * Content-Security-Policy (ATIVA): de onde as páginas podem carregar scripts, estilos, imagens,
 * mapas e conexões. O que sair da lista é BLOQUEADO pelo navegador e relatado em /api/csp, que
 * registra no log das funções do Netlify ("Violação de CSP").
 * Origem nova (vídeo do YouTube, outro mapa, outra ferramenta) precisa entrar aqui ANTES de ir ao ar.
 * - 'unsafe-inline' em script/style: o Next injeta scripts inline; usar nonce deixaria todas as
 *   páginas dinâmicas (sem cache).
 * - Google Analytics / Tag Manager e Meta Pixel só carregam após o aceite de cookies (Analytics.tsx);
 *   origens conforme a documentação do Google (GA4, inclusive Google Signals) e da Meta.
 *   www.google.com(.br) em img/connect: o GA4 manda um envio extra para /g/collect nesses domínios.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://brokers.eemovel.com.br https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.br https://www.facebook.com",
  "font-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.br https://connect.facebook.net https://www.facebook.com",
  // Conversor de HEIC do painel (heic-to) roda em um worker criado por ele mesmo
  "worker-src 'self' blob:",
  "frame-src https://www.google.com https://maps.google.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "report-uri /api/csp",
].join("; ");

const producao = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // Não anuncia "X-Powered-By: Next.js" nas respostas
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  // sharp (conversão webp→JPG no feed dos portais) é um módulo nativo: não deve ser empacotado.
  serverExternalPackages: ["sharp"],
  images: {
    // Em dev o otimizador do Next baixa e reprocessa cada foto do Supabase na hora, e com
    // galerias grandes isso estoura o tempo limite ("upstream image response timed out"),
    // deixando a página travada nos esqueletos. Fora de produção, servimos as imagens direto
    // da origem (sem otimização local). Em produção nada muda: otimizadas e em cache na CDN.
    unoptimized: !producao,
    formats: ["image/avif", "image/webp"],
    // 85 para as fotos grandes de ambiente (banner, faixas); 75 (padrão) para o resto
    qualities: [75, 85],
    // Fotos dos imóveis: Storage do Supabase (bucket público "imoveis")
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Carteira antiga (EEmovel), usada só como reserva sem Supabase configurado
      { protocol: "https", hostname: "brokers.eemovel.com.br", pathname: "/media/**" },
    ],
  },
  // O conteúdo editável (/content) é lido do disco em tempo de execução: garante que ele
  // vá junto para as funções do servidor na hospedagem (Netlify).
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
  // Atalho fácil de lembrar para o painel da consultora
  async redirects() {
    return [
      { source: "/admin", destination: "/painel", permanent: false },
      // A DM não aluga imóveis (DM-016): links antigos de /alugar vão para a venda.
      { source: "/alugar", destination: "/comprar", permanent: true },
    ];
  },
  // Cabeçalhos básicos de segurança
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Só no build de produção: em dev o React usa eval e o Keystatic carrega recursos próprios.
          ...(producao ? [{ key: "Content-Security-Policy", value: csp }] : []),
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
