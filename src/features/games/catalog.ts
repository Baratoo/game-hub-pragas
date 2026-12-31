import { gameTitle } from "@/components/game-link";
import type { PlaySession } from "@/lib/api";

import type { GameStatus, LocalEvent, LocalGame } from "./types";

export type Game = LocalGame & {
  /** Total que a Steam guarda no computador. null quando ela não informa. */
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
    const minutes = game.steamLocal?.minutes;
    games.set(game.appId, {
      ...game,
      steamSeconds: typeof minutes === "number" ? minutes * 60 : null,
      sessionSeconds: 0,
      sessions: 0,
      lastPlayedAt: latest(game.steamLocal?.lastPlayedAt, game.collector?.lastPlayedAt),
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

export const FILTERS = {
  todos: "Todos",
  instalados: "Instalados",
  favoritos: "Favoritos",
  familia: "Família",
} as const;
export const STATUS_FILTERS = {
  qualquer: "Qualquer estado",
  ...STATUS_LABEL,
  nenhum: "Sem estado",
} as const;
export const ORDERS = { recentes: "Recentes", horas: "Mais horas", nome: "A a Z" } as const;

export type View = {
  search: string;
  filter: keyof typeof FILTERS;
  status: keyof typeof STATUS_FILTERS;
  order: keyof typeof ORDERS;
};

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const byName = (a: Game, b: Game) => gameTitle(a).localeCompare(gameTitle(b), "pt-BR");
const time = (game: Game) => Math.max(game.steamSeconds ?? 0, game.sessionSeconds);

const FILTER_TEST: Record<View["filter"], (game: Game) => boolean> = {
  todos: () => true,
  instalados: (game) => game.installed.length > 0,
  favoritos: (game) => game.favorite,
  familia: (game) => game.family !== null,
};
const COMPARE: Record<View["order"], (a: Game, b: Game) => number> = {
  recentes: (a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) || byName(a, b),
  horas: (a, b) => time(b) - time(a) || byName(a, b),
  nome: byName,
};

/** Busca sem diferenciar acentos nem maiúsculas. */
export function selectGames(games: Game[], { search, filter, status, order }: View): Game[] {
  const wanted = plain(search.trim());
  return games
    .filter(
      (game) =>
        plain(gameTitle(game)).includes(wanted) &&
        FILTER_TEST[filter](game) &&
        (status === "qualquer" || (game.status ?? "nenhum") === status),
    )
    .sort(COMPARE[order]);
}
