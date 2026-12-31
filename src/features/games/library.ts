"use client";

import { useCallback } from "react";

import { api } from "@/lib/api";
import { createResource } from "@/lib/resource";

import type { LocalGame, LocalResponse } from "./types";

const [LibraryProvider, useLibraryData] = createResource<LocalResponse>("/local");
export { LibraryProvider };

/** Total da Steam em minutos, pela conta ou pelo computador. null quando nenhum dos dois informa. */
export const steamMinutes = ({ steamApi, steamLocal }: LocalGame) => {
  const known = [steamApi?.minutes, steamLocal?.minutes].filter((value) => value != null);
  return known.length > 0 ? Math.max(...known) : null;
};

/** Os tempos se sobrepõem: vale o maior, nunca a soma. */
export const playedSeconds = (game: LocalGame) =>
  Math.max((steamMinutes(game) ?? 0) * 60, game.collector?.seconds ?? 0);

export const lastPlayedAt = (game: LocalGame) =>
  Math.max(
    game.steamApi?.lastPlayedAt ?? 0,
    game.steamLocal?.lastPlayedAt ?? 0,
    game.collector?.lastPlayedAt ?? 0,
  );

/** Começou e não disse que terminou, largou ou ainda vai jogar. Do mais recente ao mais antigo. */
export const unfinished = (games: LocalGame[]) =>
  games
    .filter((game) => !game.program && playedSeconds(game) > 0 && lastPlayedAt(game) > 0)
    .filter((game) => !game.status || game.status === "playing" || game.status === "paused")
    .sort((a, b) => lastPlayedAt(b) - lastPlayedAt(a));

type Choice = Pick<LocalGame, "favorite" | "status">;

export function useLibrary() {
  const library = useLibraryData();
  const { change } = library;
  /** Muda na tela na hora e desfaz se o servidor não guardar. Devolve se deu certo. */
  const save = useCallback(
    async (game: LocalGame, choice: Partial<Choice>) => {
      const { appId, favorite, status } = game;
      const before = { favorite, status };
      const show = (value: Choice) =>
        change((data) => ({
          ...data,
          // Jogo que só veio da família ainda não está nesta lista.
          games: data.games.some((item) => item.appId === appId)
            ? data.games.map((item) => (item.appId === appId ? { ...item, ...value } : item))
            : [...data.games, { ...game, ...value }],
        }));
      const after = { ...before, ...choice };
      show(after);
      try {
        await api(`/games/${appId}`, { method: "PUT", body: after });
        return true;
      } catch {
        show(before);
        return false;
      }
    },
    [change],
  );
  return { ...library, save };
}
