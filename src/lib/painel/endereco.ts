/**
 * Endereço do imóvel no painel (DM-016).
 * - CEP → rua, bairro, cidade e UF pelo ViaCEP (gratuito, sem chave).
 * - Endereço → latitude/longitude pelo Nominatim (OpenStreetMap), para o mapa do site.
 * As duas consultas saem do servidor: o navegador não fala com serviços de fora (CSP) e o
 * visitante nunca vê rua e número (o site só mostra bairro e mapa aproximado).
 */
import "server-only";

export type EnderecoCep = { cep: string; logradouro: string; bairro: string; cidade: string; uf: string };

export const soDigitosCep = (v: string) => v.replace(/\D/g, "").slice(0, 8);

async function viaCep(digitos: string): Promise<EnderecoCep | null> {
  const r = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
  if (r.status === 400) return null;
  if (!r.ok) throw new Error(`ViaCEP respondeu ${r.status}`);
  const d = (await r.json()) as { erro?: boolean | string; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  if (d.erro) return null;
  return { cep: digitos, logradouro: d.logradouro ?? "", bairro: d.bairro ?? "", cidade: d.localidade ?? "", uf: d.uf ?? "" };
}

async function brasilApi(digitos: string): Promise<EnderecoCep | null> {
  const r = await fetch(`https://brasilapi.com.br/api/cep/v1/${digitos}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
  if (r.status === 404 || r.status === 400) return null;
  if (!r.ok) throw new Error(`BrasilAPI respondeu ${r.status}`);
  const d = (await r.json()) as { street?: string; neighborhood?: string; city?: string; state?: string };
  return { cep: digitos, logradouro: d.street ?? "", bairro: d.neighborhood ?? "", cidade: d.city ?? "", uf: d.state ?? "" };
}

/**
 * null = CEP não existe; lança erro se os dois serviços falharem (o painel avisa e não apaga nada).
 * O ViaCEP às vezes demora mais de 15 s: depois de 4 s, tenta a BrasilAPI.
 */
export async function consultarCep(cep: string): Promise<EnderecoCep | null> {
  const digitos = soDigitosCep(cep);
  if (digitos.length !== 8) return null;
  let achado: EnderecoCep | null;
  try {
    achado = await viaCep(digitos);
  } catch (e) {
    console.warn("[endereco] ViaCEP falhou, tentando a BrasilAPI:", e instanceof Error ? e.message : e);
    achado = await brasilApi(digitos);
  }
  return achado && { ...achado, cep: `${digitos.slice(0, 5)}-${digitos.slice(5)}` };
}

type Partes = { logradouro?: string | null; numero?: string | null; cidade?: string; uf?: string };

const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Coordenadas do endereço, ou null se não encontrar (o mapa mostra o bairro).
 * Tenta com o número e, se não achar, só a rua. Nunca lança erro: salvar o imóvel vem primeiro.
 */
export async function localizar(p: Partes): Promise<{ lat: number; lng: number } | null> {
  if (!p.logradouro || !p.cidade) return null;
  const tentativas = p.numero ? [`${p.numero} ${p.logradouro}`, p.logradouro] : [p.logradouro];
  for (const [n, street] of tentativas.entries()) {
    // Política do Nominatim: identificar o aplicativo e no máximo 1 pedido por segundo.
    if (n > 0) await esperar(1100);
    try {
      const q = new URLSearchParams({ street, city: p.cidade, state: p.uf ?? "", country: "Brasil", countrycodes: "br", format: "jsonv2", limit: "1" });
      const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, {
        headers: { "User-Agent": "DM-Consultoria-Patrimonial-painel/1.0", "Accept-Language": "pt-BR" },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      });
      if (!r.ok) {
        console.error(`[endereco] Nominatim respondeu ${r.status}`);
        return null;
      }
      const [achado] = (await r.json()) as { lat: string; lon: string }[];
      if (achado) {
        const lat = Number(achado.lat);
        const lng = Number(achado.lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
      }
    } catch (e) {
      console.error("[endereco] falha ao localizar o endereço:", e instanceof Error ? e.message : e);
      return null;
    }
  }
  return null;
}
