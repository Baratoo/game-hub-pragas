const TRAILERS = "https://video.akamai.steamstatic.com/store_trailers/";
const TRAILER_FILE = /^[\w/-]+\.(webm|mp4)$/;
/** Quantos vídeos o navegador pode tentar, do melhor para o pior. */
const MAX_TRAILERS = 3;

type StoreTrailer = {
  trailer_name?: unknown;
  trailer_category?: unknown;
  microtrailer?: { filename?: unknown }[];
};
/** A Steam separa os vídeos em destaques e demais. Muitos jogos só têm os demais. */
export type StoreTrailers = { highlights?: StoreTrailer[]; other_trailers?: StoreTrailer[] };

/** Diários de desenvolvimento, bastidores e trilha sonora, pelos títulos que a loja traz. */
const BEHIND_THE_SCENES = 6;

/** O que cada título indica sobre o vídeo. Vale o primeiro que combinar. */
const KINDS: [RegExp, number][] = [
  [/^(official |\d \d )?(launch|release) (?!date)/, 55],
  [/\b(launch|out now|available now|lançamento|release trailer)/, 50],
  // Só "Trailer", além do nome do jogo.
  [/^((full|hd|steam) )?trailer( \w{2,4})*$|\b(official|main|oficial) (\w+ )?trailer/, 40],
  [/\b(reveal|announce|announcement|anúncio|release)/, 30],
  [/\b(story|cinematic|cgi|campaign|gameplay|história)/, 25],
  [/\btrailer/, 20],
];
/** Conteúdo à parte: não apresenta o jogo em si. */
const EXTRA =
  /\b(accolades?|teaser|update|patch|season|s ?\d+\b|dlc|expansion|content pack|demo|beta|pre ?order|sale|anniversary|edition|soundtrack|orchestra|deep dive|dev ?log|diary|behind the scenes|features?|character|explained|101|vr)/;

/** "08_LaunchPV" e "Launch Trailer" viram palavras soltas, sem o nome do jogo. */
function words(value: string) {
  return value
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function score(game: string, { trailer_name: name, trailer_category: category }: StoreTrailer) {
  const title = typeof name === "string" ? words(name).replace(words(game), " ").trim() : "";
  const kind = KINDS.find(([pattern]) => pattern.test(title))?.[1] ?? 0;
  return kind - (EXTRA.test(title) ? 40 : 0) - (category === BEHIND_THE_SCENES ? 40 : 0);
}

/** A resposta não tem contrato: o que não for lista conta como vazio. */
const list = <T>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);

/**
 * Trailers curtos do jogo, do mais ao menos indicado. Olha todos os vídeos da loja, em qualquer
 * posição: a ordem da galeria só desempata.
 */
export function pickTrailers(game: string, trailers: StoreTrailers | undefined) {
  const ranked = [
    // O destaque foi escolhido pelo estúdio: conta a favor, sem decidir sozinho.
    ...list(trailers?.highlights).map((trailer) => ({
      trailer,
      points: score(game, trailer) + 20,
    })),
    ...list(trailers?.other_trailers).map((trailer) => ({ trailer, points: score(game, trailer) })),
  ].sort((a, b) => b.points - a.points);
  return ranked
    .map(({ trailer }) =>
      list(trailer.microtrailer).flatMap(({ filename }) => {
        const kind = typeof filename === "string" ? TRAILER_FILE.exec(filename)?.[1] : undefined;
        return kind ? [{ type: `video/${kind}`, url: `${TRAILERS}${filename}` }] : [];
      }),
    )
    .filter((sources) => sources.length > 0)
    .slice(0, MAX_TRAILERS)
    .flat();
}
