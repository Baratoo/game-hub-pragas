import { GENRES } from "@/features/games/catalog";
import { lastPlayedAt, playedSeconds, statusOf } from "@/features/games/library";
import type { LocalGame } from "@/features/games/types";

import type { ShopGame } from "./data";

// O gosto da pessoa, calculado no navegador dela com a biblioteca que já está na tela. Nada daqui
// vai para o servidor nem fica guardado (D-032).

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
/** Um jogo aberto há mais tempo que isto já é histórico. */
const RECENT_FOR = 90 * DAY;
/** O peso de um jogo recente cai à metade a cada mês. */
const HALF_LIFE = 30 * DAY;
/** Com menos jogos que isto, qualquer gosto seria adivinhação. */
const MIN_GAMES = 3;
/** Quanto o momento atual pesa: do mínimo ao máximo, conforme as horas das últimas duas semanas. */
const NOW_SHARE = { min: 0.3, max: 0.6, fullHours: 15 };
const MAIN_GENRES = 3;
const MAIN_TAGS = 6;
/** Conteúdo sexual e nudez. Sem relação com o gosto, só entra quando não é o assunto principal. */
const SEXUAL = new Set([12095, 6650]);

export type Vector = Map<number, number>;
export type Period = "now" | "history";
type Signal = { game: LocalGame; vector: Vector; now: number; history: number };

export type Taste = {
  vector: Vector;
  /** De 0 a 1: quanto do gosto vem do momento atual. */
  nowShare: number;
  signals: Signal[];
  /** Gêneros e marcadores que mais pesam: as descobertas ficam fora deles. */
  usual: Set<number>;
  rarity: (tag: number) => number;
};

/** Marcador que quase todo jogo tem, como "Um jogador", diz pouco sobre o gosto. */
export function rarityIn(pool: { tags: number[] }[]) {
  const seen = new Map<number, number>();
  for (const { tags } of pool) for (const tag of tags) seen.set(tag, (seen.get(tag) ?? 0) + 1);
  return (tag: number) => Math.log(1 + (pool.length + 1) / ((seen.get(tag) ?? 0) + 1));
}

export function unit(vector: Vector): Vector {
  const size = Math.hypot(...vector.values());
  return size > 0 ? new Map([...vector].map(([tag, value]) => [tag, value / size])) : vector;
}

/** Os marcadores vêm em ordem de importância: o primeiro vale mais que o vigésimo. */
export const vectorOf = (tags: number[], rarity: Taste["rarity"]) =>
  unit(new Map(tags.map((tag, index) => [tag, rarity(tag) / (1 + index / 5)])));

function sum(parts: { vector: Vector; weight: number }[]): Vector {
  const total: Vector = new Map();
  for (const { vector, weight } of parts) {
    if (weight <= 0) continue;
    for (const [tag, value] of vector) total.set(tag, (total.get(tag) ?? 0) + value * weight);
  }
  return unit(total);
}

export function similarity(a: Vector, b: Vector) {
  let total = 0;
  for (const [tag, value] of a) total += value * (b.get(tag) ?? 0);
  return total;
}

const recentHours = (game: LocalGame) => (game.steamApi?.recentMinutes ?? 0) / 60;

/** Duas últimas semanas, mais o que foi aberto há pouco e vai perdendo peso. */
function nowWeight(game: LocalGame, now: number) {
  const age = now - lastPlayedAt(game);
  const hours = Math.min(playedSeconds(game) / HOUR, 20);
  const lately =
    age <= RECENT_FOR ? 0.5 * Math.sqrt(hours) * 0.5 ** (Math.max(age, 0) / HALF_LIFE) : 0;
  return Math.sqrt(recentHours(game)) + lately;
}

/** Horas amortecidas: 800 horas em um jogo não valem 40 vezes as 20 de outro. */
function historyWeight(game: LocalGame) {
  const hours = Math.log1p(playedSeconds(game) / HOUR);
  const wanted = game.status === "want" ? 0.7 : 0;
  const liked = game.favorite ? 1.6 : statusOf(game) === "finished" ? 1.2 : 1;
  return (hours + wanted) * liked + (game.favorite ? 0.7 : 0);
}

/** null quando os dados não bastam para falar em gosto pessoal. */
export function readTaste(library: LocalGame[], pool: ShopGame[], now: number): Taste | null {
  const rarity = rarityIn(pool);
  const signals = library
    .filter((game) => !game.program && game.status !== "dropped" && game.tags.length > 0)
    .map((game) => ({
      game,
      vector: vectorOf(game.tags, rarity),
      now: nowWeight(game, now),
      history: historyWeight(game),
    }))
    .filter((signal) => signal.now > 0 || signal.history > 0);
  // Um jogo aberto por minutos ainda não diz nada.
  const solid = signals.filter(
    ({ game }) => game.favorite || game.status === "want" || playedSeconds(game) >= HOUR,
  );
  if (solid.length < MIN_GAMES) return null;

  const current = sum(signals.map(({ vector, now: weight }) => ({ vector, weight })));
  const past = sum(signals.map(({ vector, history: weight }) => ({ vector, weight })));
  const hours = signals.reduce((total, { game }) => total + recentHours(game), 0);
  const volume = Math.min(hours / NOW_SHARE.fullHours, 1);
  const nowShare =
    current.size === 0 ? 0 : NOW_SHARE.min + (NOW_SHARE.max - NOW_SHARE.min) * volume;
  const vector = sum([
    { vector: current, weight: nowShare },
    { vector: past, weight: 1 - nowShare },
  ]);
  const ordered = [...vector].sort((a, b) => b[1] - a[1]);
  // Marcador fraco, como "Um jogador", não define o costume de ninguém.
  const strong = ordered.filter(([, value]) => value >= 0.4 * (ordered[0]?.[1] ?? 0));
  const usual = [
    ...ordered.filter(([tag]) => tag in GENRES).slice(0, MAIN_GENRES),
    ...strong.slice(0, MAIN_TAGS),
  ].map(([tag]) => tag);
  return { vector, nowShare, signals, usual: new Set(usual), rarity };
}

/**
 * Pares de gêneros para procurar na loja: um do momento atual e outro do histórico. Os dois saem do
 * mesmo jogo, para a combinação existir de verdade.
 */
export function searchesFor(taste: Taste): number[][] {
  const pairs = new Map<string, number[]>();
  for (const period of ["now", "history"] as const) {
    const ranked = taste.signals.filter((signal) => signal[period] > 0);
    ranked.sort((a, b) => b[period] - a[period]);
    for (const { vector } of ranked) {
      const pair = [...vector]
        .map(([tag, value]) => [tag, value * (taste.vector.get(tag) ?? 0)] as const)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([tag]) => tag)
        .sort((a, b) => a - b);
      const key = pair.join();
      if (pair.length < 2 || pairs.has(key)) continue;
      pairs.set(key, pair);
      break;
    }
  }
  return [...pairs.values()];
}

/** Par de gêneros de um jogo, para procurar parecidos na loja. */
export function pairOf({ tags }: Pick<LocalGame, "tags">) {
  const genres = tags.filter((tag) => tag in GENRES);
  return (genres.length > 0 ? genres : tags).slice(0, 2).sort((a, b) => a - b);
}

// ---- Escolha dos jogos

/** O jogo da pessoa que mais explica a sugestão. */
export type Because = { game: LocalGame; period: Period };
export type Choice = { game: ShopGame; because: Because | null };
export type Banner = Choice & { kind: Period | "launch" | "deal" | "discovery" | "global" };

export type Lists = { new: ShopGame[]; deals: ShopGame[]; top: ShopGame[]; found: ShopGame[] };
export type Known = {
  library: LocalGame[];
  removed: number[];
  shared: { appId: number; name: string | null }[];
};

const EDITION =
  /\b(enhanced|remastered|definitive|complete|ultimate|deluxe|gold|goty|game of the year|legacy|anniversary|special|standard|reloaded|\d{4}) edition\b|\b(enhanced|remastered|goty)\b/g;
/** "GTA V" e "GTA V Enhanced" têm números diferentes na Steam, mas são o mesmo jogo. */
export const baseName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\p{Diacritic}™®©]/gu, "")
    .toLowerCase()
    .replace(EDITION, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const quality = ({ reviews }: ShopGame) => (reviews ? reviews.positive / 100 : 0);
export const isWellRated = ({ reviews }: ShopGame) =>
  reviews !== null && reviews.positive >= 75 && reviews.count >= 200;
/** Desconto vencido não é oferta: a lista guardada pode ter até algumas horas. */
export const hasDeal = ({ price }: ShopGame, now: number) =>
  price !== null && price.percent > 0 && (price.endsAt === null || price.endsAt > now);
const isSexual = ({ tags }: ShopGame) => tags.slice(0, 5).some((tag) => SEXUAL.has(tag));
const isLaunch = ({ releasedAt }: ShopGame, now: number) =>
  releasedAt !== null && releasedAt <= now && now - releasedAt <= RECENT_FOR;

const unique = (games: ShopGame[]) => [
  ...new Map(games.map((game) => [game.appId, game])).values(),
];

const LIMITS = { recommended: 12, deals: 12, discoveries: 8, banners: 5, similar: 4 };

const weightOf = (period: Period) => (signal: Signal) => signal[period];

/** Jogos que contam em cada período. O que se joga agora não precisa ser repetido como histórico. */
function signalsOf({ signals }: Taste, period: Period) {
  const active = signals.filter((signal) => signal[period] > 0);
  if (period === "now") return active;
  const older = active.filter(({ game }) => recentHours(game) === 0);
  return older.length > 0 ? older : active;
}

function explain(taste: Taste, vector: Vector, period: Period): Because | null {
  let best: { game: LocalGame; value: number } | null = null;
  for (const signal of signalsOf(taste, period)) {
    // O quadrado favorece o jogo realmente parecido, e não só o mais jogado.
    const value = similarity(signal.vector, vector) ** 2 * weightOf(period)(signal);
    if (value > (best?.value ?? 0)) best = { game: signal.game, value };
  }
  return best && { game: best.game, period };
}

/** O que a pessoa já tem, removeu ou pode jogar pela família, com outro número também. */
function knownTo({ library, removed, shared }: Known) {
  const ids = new Set([
    ...library.map(({ appId }) => appId),
    ...removed,
    ...shared.map(({ appId }) => appId),
  ]);
  const names = new Set(
    [...library, ...shared].flatMap(({ name }) => (name ? [baseName(name)] : [])),
  );
  return { ids, names };
}

/** Os mais parecidos com um jogo só, entre os achados na loja. "pool" diz o que é comum na Steam. */
export function similarTo(game: LocalGame, found: ShopGame[], pool: ShopGame[], known: Known) {
  const { ids, names } = knownTo({ ...known, library: [...known.library, game] });
  const rarity = rarityIn(pool);
  const target = vectorOf(game.tags, rarity);
  return unique(found)
    .filter((item) => !ids.has(item.appId) && !names.has(baseName(item.name)))
    .filter((item) => isWellRated(item) && !isSexual(item))
    .map((item) => ({
      item,
      value: similarity(vectorOf(item.tags, rarity), target) * (0.8 + 0.2 * quality(item)),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, LIMITS.similar)
    .map(({ item }) => item);
}

/** Monta as partes pessoais da página. Sem gosto conhecido, só os banners gerais. */
export function chooseGames(taste: Taste | null, lists: Lists, known: Known, now: number) {
  const { ids, names } = knownTo(known);
  const isNew = (game: ShopGame) => !ids.has(game.appId) && !names.has(baseName(game.name));
  const pool = unique([...lists.found, ...lists.deals, ...lists.new, ...lists.top]).filter(
    (game) => isNew(game) && isWellRated(game),
  );

  /** Cada jogo aparece uma vez só nas partes pessoais. */
  const take = (games: ShopGame[], limit: number) => {
    const taken: ShopGame[] = [];
    for (const game of games) {
      if (taken.length === limit) break;
      if (!isNew(game)) continue;
      ids.add(game.appId);
      names.add(baseName(game.name));
      taken.push(game);
    }
    return taken;
  };

  if (!taste) {
    const wide = [...lists.new, ...lists.top].filter(
      (game) => isWellRated(game) && !isSexual(game) && game.bannerUrl,
    );
    return {
      banners: take(unique(wide), LIMITS.banners).map((game): Banner => ({
        game,
        because: null,
        kind: "global",
      })),
      recommended: [],
      deals: [],
      discoveries: [],
    };
  }

  const vectors = new Map(pool.map((game) => [game.appId, vectorOf(game.tags, taste.rarity)]));
  const vectorFor = (game: ShopGame) => vectors.get(game.appId) ?? new Map<number, number>();
  const rank = (games: ShopGame[], value: (game: ShopGame) => number) =>
    games
      .map((game) => ({ game, value: value(game) }))
      .sort((a, b) => b.value - a.value)
      .map(({ game }) => game);
  /** Os que combinam de verdade com um período, em comparação com o melhor que há para ele. */
  const matching = (vector: Vector) => {
    const fit = (game: ShopGame) =>
      similarity(vectorFor(game), vector) * (0.8 + 0.2 * quality(game));
    const ranked = rank(pool, fit);
    const enough = ranked[0] ? fit(ranked[0]) * 0.5 : 0;
    return ranked.filter((game) => fit(game) > 0 && fit(game) >= enough);
  };
  const near = (period: Period) =>
    matching(sum(signalsOf(taste, period).map((s) => ({ vector: s.vector, weight: s[period] }))));
  const fits = { now: taste.nowShare > 0 ? near("now") : [], history: near("history") };
  const matches = matching(taste.vector);
  const usualFor = new Set([...matches, ...fits.now, ...fits.history].map(({ appId }) => appId));

  /** Longe do que a pessoa costuma jogar e muito bem avaliado; um ponto em comum desempata. */
  const outside = rank(
    pool.filter(
      (game) =>
        !usualFor.has(game.appId) &&
        !game.tags.slice(0, 8).some((tag) => taste.usual.has(tag)) &&
        !isSexual(game) &&
        (game.reviews?.positive ?? 0) >= 85 &&
        (game.reviews?.count ?? 0) >= 1000,
    ),
    (game) =>
      quality(game) +
      0.5 * similarity(vectorFor(game), taste.vector) +
      0.04 * Math.log10(game.reviews?.count ?? 1),
  );

  const wide = (games: ShopGame[]) => games.filter((game) => game.bannerUrl);
  /** O período que mais explica um jogo escolhido pelo gosto inteiro. */
  const explainBest = (game: ShopGame) =>
    explain(taste, vectorFor(game), fits.now.includes(game) ? "now" : "history");
  const banner = (games: ShopGame[], kind: Banner["kind"], limit = 1) =>
    take(wide(games), limit).map((game): Banner => {
      if (kind === "discovery") return { game, because: null, kind };
      const period = kind === "now" || kind === "history" ? kind : null;
      return {
        game,
        because: period ? explain(taste, vectorFor(game), period) : explainBest(game),
        kind,
      };
    });
  const launches = matches.filter((game) => isLaunch(game, now));
  const discounts = matches.filter(
    (game) => hasDeal(game, now) && (game.price?.percent ?? 0) >= 50,
  );
  // A novidade escolhe primeiro: senão ela sairia como "do histórico" e a vaga ficaria vazia.
  const launch = banner(launches, "launch");
  const fresh = launch.length > 0 ? launch : banner(discounts, "deal");
  // Sem nada recente, o histórico ocupa o lugar do momento atual.
  const current = banner(fits.now, "now", 2);
  const banners = [
    ...current,
    ...fresh,
    ...banner(fits.history, "history", LIMITS.banners - 1 - current.length - fresh.length),
    ...banner(outside, "discovery"),
  ];
  // Alterna os tipos: a novidade e a descoberta não ficam sempre no fim.
  const order = ["now", "launch", "deal", "history", "discovery"];
  const first = order.flatMap((kind) => banners.find((item) => item.kind === kind) ?? []);
  const sorted = [...first, ...banners.filter((item) => !first.includes(item))];

  /**
   * Divide as vagas entre o momento e o histórico: poucos dias de um gênero novo mudam a página,
   * mas não apagam o que a pessoa gosta há anos.
   */
  const mix = (limit: number, choose: (games: ShopGame[]) => ShopGame[]) => {
    const queues = { now: choose(fits.now), history: choose(fits.history) };
    const picks: Choice[] = [];
    let fromNow = 0;
    while (picks.length < limit) {
      const wanted: Period = fromNow < taste.nowShare * (picks.length + 1) ? "now" : "history";
      const other: Period = wanted === "now" ? "history" : "now";
      const period = queues[wanted].some(isNew) ? wanted : other;
      const [game] = take(queues[period], 1);
      if (!game) break;
      if (period === "now") fromNow += 1;
      picks.push({ game, because: explain(taste, vectorFor(game), period) });
    }
    return picks;
  };
  const recommended = mix(LIMITS.recommended, (games) => games);
  // Entre jogos quase igualmente parecidos, o desconto maior vem antes.
  const deals = mix(LIMITS.deals, (games) => {
    const order = new Map(games.map((game, index) => [game.appId, index]));
    return rank(
      games.filter((game) => hasDeal(game, now)),
      (game) => (game.price?.percent ?? 0) / 10 - (order.get(game.appId) ?? 0),
    );
  });
  return {
    banners: sorted,
    recommended,
    deals,
    discoveries: varied(outside, isNew, take, LIMITS.discoveries),
  };
}

/** Um jogo de cada gênero por volta, para as descobertas não serem todas iguais. */
function varied(
  games: ShopGame[],
  isNew: (game: ShopGame) => boolean,
  take: (games: ShopGame[], limit: number) => ShopGame[],
  limit: number,
) {
  const genreOf = ({ tags }: ShopGame) => tags.find((tag) => tag in GENRES) ?? 0;
  const groups = [...Map.groupBy(games.filter(isNew), genreOf).values()];
  const mixed: ShopGame[] = [];
  for (let round = 0; groups.some((group) => group[round]); round += 1) {
    mixed.push(...groups.flatMap((group) => group[round] ?? []));
  }
  return take(mixed, limit);
}

/** Só diz o que os dados mostram. */
export function reasonText({ game, period }: Because, now: number) {
  const name = game.name ?? `Jogo ${game.appId}`;
  if (period === "now") {
    const lately = recentHours(game) > 0 || now - lastPlayedAt(game) <= 14 * DAY;
    return `Parecido com ${name}, que você jogou ${lately ? "nas últimas semanas" : "há pouco tempo"}`;
  }
  if (game.favorite) return `Parecido com ${name}, um dos seus favoritos`;
  if (game.status === "want") return `Parecido com ${name}, que você quer jogar`;
  const hours = Math.floor(playedSeconds(game) / HOUR);
  return hours > 0
    ? `Parecido com ${name}, em que você tem ${hours.toLocaleString("pt-BR")} h`
    : `Parecido com ${name}, da sua biblioteca`;
}
