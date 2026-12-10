/** "Água Verde" → "agua-verde" */
export function slugificar(t: string) {
  return t
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Endereço da página do imóvel: tipo + quartos + bairro + cidade + código (o código garante que é único). */
export function slugImovel(i: { tipo: string; quartos: number | null; bairro: string; cidade: string; codigo: string }) {
  const quartos = i.quartos ? `${i.quartos} quartos` : "";
  return `${slugificar(`${i.tipo} ${quartos} ${i.bairro} ${i.cidade}`)}-${slugificar(i.codigo)}`;
}

/** Categoria usada nos filtros (Casa × Apartamento). */
export function categoriaDoTipo(tipo: string) {
  return ["Casa", "Sobrado", "Casa em condomínio", "Chácara"].includes(tipo) ? "Casa" : tipo === "Terreno" || tipo === "Comercial" ? tipo : "Apartamento";
}
