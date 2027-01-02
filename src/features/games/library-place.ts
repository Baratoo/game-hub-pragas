/**
 * Onde a pessoa estava na Biblioteca ao abrir um jogo: filtros, quantas capas e a altura da página.
 * Fica só na memória: recarregar o site começa do topo.
 */
type Place = { query: string; limit: number; scroll: number };

let place: Place | null = null;
let returning = false;

export function rememberPlace(limit: number) {
  place = { query: window.location.search, limit, scroll: window.scrollY };
}

/** O endereço da Biblioteca com os filtros de antes. null quando a pessoa não veio dela. */
export const placeHref = () => place && `/biblioteca${place.query}`;

/** O botão "Biblioteca" da página do jogo foi usado: a próxima lista volta à mesma altura. */
export function returnToPlace() {
  returning = true;
}

/** Quantas capas mostrar. O "voltar" do navegador também precisa disto para achar a altura certa. */
export const limitFor = (params: URLSearchParams) =>
  place && new URLSearchParams(place.query).toString() === params.toString() ? place.limit : null;

export function takeScroll() {
  const scroll = returning ? (place?.scroll ?? null) : null;
  returning = false;
  return scroll;
}
