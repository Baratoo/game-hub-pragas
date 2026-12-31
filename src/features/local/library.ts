"use client";

import { useCallback } from "react";

import { api } from "@/lib/api";
import { createResource } from "@/lib/resource";

import type { GameStatus, LocalGame, LocalResponse } from "./types";

const [LibraryProvider, useLibraryData] = createResource<LocalResponse>("/local");
export { LibraryProvider };

export const STATUS_LABEL: Record<GameStatus, string> = {
  want: "Quero jogar",
  playing: "Em andamento",
  finished: "Finalizado",
  paused: "Pausado",
  dropped: "Abandonado",
};

export const gameTitle = (game: { appId: number; name: string | null }) =>
  game.name ?? `Jogo ${game.appId}`;

/** Os dois tempos se sobrepõem: vale o maior, nunca a soma. */
export const playedSeconds = (game: LocalGame) =>
  Math.max((game.steamLocal?.minutes ?? 0) * 60, game.collector?.seconds ?? 0);

export const lastPlayedAt = (game: LocalGame) =>
  Math.max(game.steamLocal?.lastPlayedAt ?? 0, game.collector?.lastPlayedAt ?? 0);

/** Começou e não disse que terminou, largou ou ainda vai jogar. Do mais recente ao mais antigo. */
export const unfinished = (games: LocalGame[]) =>
  games
    .filter((game) => playedSeconds(game) > 0 && lastPlayedAt(game) > 0)
    .filter((game) => !game.status || game.status === "playing" || game.status === "paused")
    .sort((a, b) => lastPlayedAt(b) - lastPlayedAt(a));

type Choice = Pick<LocalGame, "favorite" | "status">;

export function useLibrary() {
  const library = useLibraryData();
  const { change } = library;
  /** Muda na tela na hora e desfaz se o servidor não guardar. Devolve se deu certo. */
  const save = useCallback(
    async ({ appId, favorite, status }: LocalGame, choice: Partial<Choice>) => {
      const before = { favorite, status };
      const show = (value: Choice) =>
        change((data) => ({
          ...data,
          games: data.games.map((game) => (game.appId === appId ? { ...game, ...value } : game)),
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
