import { gameTitle } from "@/components/game-link";
import type { PlaySession } from "@/lib/api";

import { lastPlayedAt, steamMinutes } from "./library";
import type { GameStatus, LocalEvent, LocalGame } from "./types";

export type Game = LocalGame & {
  /** Total da Steam, da conta ou do computador. null quando ela não informa. */
  steamSeconds: number | null;
  /** Soma das sessões. Já faz parte do total da Steam: nunca somar os dois. */
  sessionSeconds: number;
  sessions: number;
  lastPlayedAt: number | null;
  /** Falso quando o jogo só aparece em instalações antigas: o servidor não guarda estado dele. */
  canChoose: boolean;
};

const latest = (...times: (number | null | undefined)[]) =>
  Math.max(...times.map((time) => time ?? 0)) || null;

/** Junta o que veio da biblioteca com os jogos que só aparecem em sessões ou instalações. */
export function buildCatalog(
  local: LocalGame[],
  sessions: PlaySession[],
  events: LocalEvent[] = [],
): Game[] {
  const games = new Map<number, Game>();
  for (const game of local) {
    const minutes = steamMinutes(game);
    games.set(game.appId, {
      ...game,
      steamSeconds: minutes === null ? null : minutes * 60,
      sessionSeconds: 0,
      sessions: 0,
      lastPlayedAt: lastPlayedAt(game) || null,
      canChoose: true,
    });
  }
  const find = ({ appId, name, imageUrl }: PlaySession | LocalEvent) => {
    const known = games.get(appId);
    if (known) return known;
    const game: Game = {
      appId,
      name,
      imageUrl,
      capsuleUrl: null,
      owned: null,
      program: false,
      tags: [],
      achievements: null,
      steamApi: null,
      steamLocal: null,
      collector: null,
      family: null,
      installed: [],
      workshop: null,
      favorite: false,
      status: null,
      steamSeconds: null,
      sessionSeconds: 0,
      sessions: 0,
      lastPlayedAt: null,
      canChoose: false,
    };
    games.set(appId, game);
    return game;
  };
  events.forEach(find);
  for (const session of sessions) {
    const game = find(session);
    game.sessionSeconds += session.endedAt - session.startedAt;
    game.sessions += 1;
    game.lastPlayedAt = latest(game.lastPlayedAt, session.endedAt);
    // Sem resumo do servidor, o tempo do cartão vem das próprias sessões.
    if (!game.canChoose) {
      const { sessions: count, sessionSeconds: seconds } = game;
      game.collector = { sessions: count, seconds, lastPlayedAt: game.lastPlayedAt! };
    }
  }
  return [...games.values()];
}

export const STATUS_LABEL: Record<GameStatus, string> = {
  want: "Quero jogar",
  playing: "Em andamento",
  finished: "Finalizado",
  paused: "Pausado",
  dropped: "Abandonado",
};

/** Tempo que vale para mostrar e comparar: o maior entre a Steam e as sessões. */
export const knownSeconds = (game: Game) => Math.max(game.steamSeconds ?? 0, game.sessionSeconds);

export const isPlayed = (game: Game) => knownSeconds(game) > 0 || game.lastPlayedAt !== null;
/** Só afirma "nunca jogado" quando a Steam informou zero. Sem informação, não dá para dizer. */
export const isNeverPlayed = (game: Game) => game.steamSeconds === 0 && !isPlayed(game);

/** De 0 a 1. null quando o jogo não tem conquistas ou ainda não se sabe. */
export const progressOf = ({ achievements }: Game) =>
  achievements && achievements.total > 0 ? achievements.unlocked / achievements.total : null;

export const FILTERS = {
  todos: "Todos",
  jogados: "Jogados",
  nunca: "Nunca jogados",
  instalados: "Instalados",
  favoritos: "Favoritos",
} as const;
export const STATUS_FILTERS = {
  qualquer: "Qualquer estado",
  ...STATUS_LABEL,
  nenhum: "Sem estado",
} as const;
export const HOURS = {
  qualquer: "Qualquer tempo",
  ate2: "Menos de 2 h",
  ate10: "De 2 a 10 h",
  ate50: "De 10 a 50 h",
  mais50: "50 h ou mais",
} as const;
export const PROGRESS = {
  qualquer: "Qualquer progresso",
  completas: "Todas as conquistas",
  metade: "Metade ou mais",
  comecadas: "Menos da metade",
  zeradas: "Nenhuma conquista ainda",
  sem: "Sem conquistas no jogo",
} as const;
export const ORIGINS = {
  qualquer: "Qualquer origem",
  conta: "Na minha conta Steam",
  familia: "Aberto pela família",
  fora: "Fora da minha conta",
  programas: "Programas",
} as const;
export const ORDERS = {
  recentes: "Jogados por último",
  horas: "Mais horas",
  quinzena: "Mais horas em 2 semanas",
  conquistas: "Mais conquistas",
  nome: "A a Z",
} as const;

/** Marcadores da loja usados como gênero, com o nome que a Steam dá em português. */
export const GENRES: Record<number, string> = {
  19: "Ação",
  21: "Aventura",
  176981: "Battle Royale",
  597: "Casual",
  1643: "Construção",
  1685: "Cooperativo",
  699: "Corrida",
  701: "Esportes",
  9: "Estratégia",
  1687: "Furtivo",
  492: "Indie",
  1743: "Luta",
  1718: "MOBA",
  1695: "Mundo Aberto",
  128: "Multijogador Massivo",
  1625: "Plataforma",
  1664: "Quebra-Cabeça",
  1716: "Roguelike",
  122: "RPG",
  599: "Simulação",
  1662: "Sobrevivência",
  29482: "Soulslike",
  1667: "Terror",
  1774: "Tiro",
};

export type View = {
  search: string;
  filter: keyof typeof FILTERS;
  status: keyof typeof STATUS_FILTERS;
  /** Número do marcador; 0 para todos. */
  genre: number;
  hours: keyof typeof HOURS;
  progress: keyof typeof PROGRESS;
  origin: keyof typeof ORIGINS;
  order: keyof typeof ORDERS;
};
export const INITIAL_VIEW: View = {
  search: "",
  filter: "todos",
  status: "qualquer",
  genre: 0,
  hours: "qualquer",
  progress: "qualquer",
  origin: "qualquer",
  order: "recentes",
};

const PARAMS = {
  search: "busca",
  filter: "filtro",
  status: "estado",
  genre: "genero",
  hours: "horas",
  progress: "conquistas",
  origin: "origem",
  order: "ordem",
} as const satisfies Record<keyof View, string>;

/** Lê as escolhas do endereço. Valor desconhecido é ignorado. */
export function readView(params: URLSearchParams): View {
  const read = <T extends string>(key: keyof View, options: Record<T, string>) => {
    const value = params.get(PARAMS[key]);
    return value !== null && Object.hasOwn(options, value) ? (value as T) : undefined;
  };
  const genre = Number(params.get(PARAMS.genre));
  return {
    search: params.get(PARAMS.search) ?? "",
    filter: read("filter", FILTERS) ?? INITIAL_VIEW.filter,
    status: read("status", STATUS_FILTERS) ?? INITIAL_VIEW.status,
    genre: Object.hasOwn(GENRES, genre) ? genre : 0,
    hours: read("hours", HOURS) ?? INITIAL_VIEW.hours,
    progress: read("progress", PROGRESS) ?? INITIAL_VIEW.progress,
    // Links antigos usavam "filtro=familia".
    origin:
      read("origin", ORIGINS) ??
      (params.get(PARAMS.filter) === "familia" ? "familia" : INITIAL_VIEW.origin),
    order: read("order", ORDERS) ?? INITIAL_VIEW.order,
  };
}

/** Só o que difere do inicial vai para o endereço. */
export function writeView(view: View): string {
  const query = new URLSearchParams();
  for (const key of Object.keys(PARAMS) as (keyof View)[]) {
    if (view[key] !== INITIAL_VIEW[key]) query.set(PARAMS[key], String(view[key]));
  }
  return query.toString();
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const byName = (a: Game, b: Game) => gameTitle(a).localeCompare(gameTitle(b), "pt-BR");

const FILTER_TEST: Record<View["filter"], (game: Game) => boolean> = {
  todos: () => true,
  jogados: isPlayed,
  nunca: isNeverPlayed,
  instalados: (game) => game.installed.length > 0,
  favoritos: (game) => game.favorite,
};
/** Tempo desconhecido não entra em faixa nenhuma: não é zero. */
const between = (from: number, to: number) => (game: Game) => {
  const hours = knownSeconds(game) / 3600;
  return (hours > 0 || game.steamSeconds !== null) && hours >= from && hours < to;
};
const HOURS_TEST: Record<View["hours"], (game: Game) => boolean> = {
  qualquer: () => true,
  ate2: between(0, 2),
  ate10: between(2, 10),
  ate50: between(10, 50),
  mais50: between(50, Infinity),
};
const inProgress = (test: (value: number) => boolean) => (game: Game) => {
  const value = progressOf(game);
  return value !== null && test(value);
};
const PROGRESS_TEST: Record<View["progress"], (game: Game) => boolean> = {
  qualquer: () => true,
  completas: inProgress((value) => value === 1),
  metade: inProgress((value) => value >= 0.5 && value < 1),
  comecadas: inProgress((value) => value > 0 && value < 0.5),
  zeradas: inProgress((value) => value === 0),
  sem: (game) => game.achievements?.total === 0,
};
const ORIGIN_TEST: Record<View["origin"], (game: Game) => boolean> = {
  qualquer: () => true,
  conta: (game) => game.owned === true,
  familia: (game) => game.family !== null,
  fora: (game) => game.owned === false,
  programas: () => true,
};
const COMPARE: Record<View["order"], (a: Game, b: Game) => number> = {
  recentes: (a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) || byName(a, b),
  horas: (a, b) => knownSeconds(b) - knownSeconds(a) || byName(a, b),
  quinzena: (a, b) =>
    (b.steamApi?.recentMinutes ?? 0) - (a.steamApi?.recentMinutes ?? 0) || byName(a, b),
  conquistas: (a, b) => (progressOf(b) ?? -1) - (progressOf(a) ?? -1) || byName(a, b),
  nome: byName,
};

/** Busca sem diferenciar acentos nem maiúsculas. Programas só aparecem na busca ou no filtro deles. */
export function selectGames(games: Game[], view: View): Game[] {
  const wanted = plain(view.search.trim());
  return games
    .filter(
      (game) =>
        (game.program
          ? view.origin === "programas" || wanted !== ""
          : view.origin !== "programas") &&
        plain(gameTitle(game)).includes(wanted) &&
        FILTER_TEST[view.filter](game) &&
        (view.status === "qualquer" || (game.status ?? "nenhum") === view.status) &&
        (view.genre === 0 || game.tags.includes(view.genre)) &&
        HOURS_TEST[view.hours](game) &&
        PROGRESS_TEST[view.progress](game) &&
        ORIGIN_TEST[view.origin](game),
    )
    .sort(COMPARE[view.order]);
}

/** Números da biblioteca inteira. Programas não contam como jogos. */
export function summarizeLibrary(all: Game[]) {
  const games = all.filter((game) => !game.program);
  const withProgress = games.filter((game) => progressOf(game) !== null);
  return {
    games: games.length,
    owned: games.filter((game) => game.owned).length,
    played: games.filter(isPlayed).length,
    never: games.filter(isNeverPlayed).length,
    seconds: games.reduce((sum, game) => sum + knownSeconds(game), 0),
    unlocked: withProgress.reduce((sum, game) => sum + game.achievements!.unlocked, 0),
    complete: withProgress.filter((game) => progressOf(game) === 1).length,
    gamesWithProgress: withProgress.length,
  };
}
