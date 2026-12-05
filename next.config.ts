import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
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
    return [{ source: "/admin", destination: "/painel", permanent: false }];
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
