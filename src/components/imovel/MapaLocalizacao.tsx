/**
 * Mapa do Google com a localização do imóvel (endereço completo no site, pedido da dona em 2026-12-09).
 * Com coordenadas, marca o ponto; sem elas, procura pelo texto (rua ou bairro).
 *
 * Com NEXT_PUBLIC_GOOGLE_MAPS_KEY usa a Maps Embed API oficial; sem a chave,
 * usa o embed público do Google Maps (o mesmo tipo de mapa do site atual).
 */
export default function MapaLocalizacao({
  lat,
  lng,
  rotulo,
}: {
  lat: number | null;
  lng: number | null;
  rotulo: string;
}) {
  const chave = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
  const q = encodeURIComponent(lat != null && lng != null ? `${lat},${lng}` : rotulo);
  const src = chave
    ? `https://www.google.com/maps/embed/v1/place?key=${chave}&q=${q}&zoom=16&language=pt-BR`
    : `https://maps.google.com/maps?q=${q}&z=16&t=m&hl=pt-BR&output=embed`;

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] border border-line bg-mist sm:aspect-[16/8]">
      <iframe
        src={src}
        title={`Mapa do imóvel: ${rotulo}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="absolute inset-0 size-full grayscale-[35%]"
      />
    </div>
  );
}
