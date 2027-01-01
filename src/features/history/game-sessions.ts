"use client";

import { useMemo } from "react";

import { useLibrary } from "@/features/games/library";

import { useSessions } from "./sessions";

/**
 * Sessões só de jogos. Programas, como o Soundpad e o Wallpaper Engine, continuam guardados e na
 * página deles, mas não entram no Histórico nem nas contas.
 */
export function useGameSessions() {
  const { items, status, retry } = useSessions();
  const library = useLibrary();
  // Sem saber o que é programa, ele apareceria e sumiria. Se a biblioteca falhar, mostra tudo.
  const waiting = library.status === "loading";
  const games = useMemo(() => {
    if (waiting) return [];
    const programs = new Set(
      library.data?.games.filter((game) => game.program).map((game) => game.appId),
    );
    return items.filter(({ appId }) => !programs.has(appId));
  }, [items, library.data, waiting]);
  return { items: games, status: waiting && status === "ready" ? "loading" : status, retry };
}
