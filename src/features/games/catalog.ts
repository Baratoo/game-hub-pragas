import { gameTitle } from "@/components/game-link";
import type { PlaySession } from "@/lib/api";

import type { LocalEvent, LocalGame } from "./types";

export type Game = Omit<LocalGame, "steamLocal" | "collector"> & {
  /** Total que a Steam guarda no computador. null quando ela não informa. */
  steamSeconds: number | null;
  /** Soma das sessões. Já faz parte do total da Steam: nunca somar os dois. */
  sessionSeconds: number;
  sessions: number;
  lastPlayedAt: number | null;
};

const latest = (...times: (number | null | undefined)[]) =>
  Math.max(...times.map((time) => time ?? 0)) || null;

/** Junta o que veio do computador com os jogos que só aparecem em sessões ou instalações. */
export function buildCatalog(
  local: LocalGame[],
  sessions: PlaySession[],
  events: LocalEvent[] = [],
): Game[] {
  const games = new Map<number, Game>();
  for (const { steamLocal, collector, ...game } of local) {
    games.set(game.appId, {
      ...game,
      steamSeconds: typeof steamLocal?.minutes === "number" ? steamLocal.minutes * 60 : null,
      sessionSeconds: 0,
      sessions: 0,
      lastPlayedAt: latest(steamLocal?.lastPlayedAt, collector?.lastPlayedAt),
    });
  }
  const find = ({ appId, name, imageUrl }: PlaySession | LocalEvent) => {
    const known = games.get(appId);
    if (known) return known;
    const game: Game = {
      appId,
      name,
      imageUrl,
      family: null,
      installed: [],
      workshop: null,
      steamSeconds: null,
      sessionSeconds: 0,
      sessions: 0,
      lastPlayedAt: null,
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
  }
  return [...games.values()];
}

export const FILTERS = { todos: "Todos", instalados: "Instalados", familia: "Família" } as const;
export const ORDERS = { recentes: "Recentes", horas: "Mais horas", nome: "A a Z" } as const;
export type Filter = keyof typeof FILTERS;
export type Order = keyof typeof ORDERS;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const byName = (a: Game, b: Game) => gameTitle(a).localeCompare(gameTitle(b), "pt-BR");
const time = (game: Game) => Math.max(game.steamSeconds ?? 0, game.sessionSeconds);

/** Busca sem diferenciar acentos nem maiúsculas. */
export function selectGames(games: Game[], search: string, filter: Filter, order: Order): Game[] {
  const wanted = plain(search.trim());
  const compare = {
    recentes: (a: Game, b: Game) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) || byName(a, b),
    horas: (a: Game, b: Game) => time(b) - time(a) || byName(a, b),
    nome: byName,
  }[order];
  return games
    .filter(
      (game) =>
        plain(gameTitle(game)).includes(wanted) &&
        (filter !== "instalados" || game.installed.length > 0) &&
        (filter !== "familia" || game.family !== null),
    )
    .sort(compare);
}
