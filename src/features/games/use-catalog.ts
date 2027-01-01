"use client";

import { useMemo } from "react";

import { useFamily } from "@/features/family/data";
import { readGames } from "@/features/family/family";
import { useSessions } from "@/features/history/sessions";

import { buildCatalog } from "./catalog";
import { useLibrary } from "./library";

/** Todos os jogos conhecidos. Só fica pronto com a biblioteca e as sessões completas. */
export function useCatalog() {
  const { items, status, retry } = useSessions();
  const library = useLibrary();
  const { data } = library;
  // Opcional: enquanto carrega ou se falhar, a biblioteca aparece sem os jogos da família.
  const family = useFamily();
  const shared = useMemo(() => (family.data ? readGames(family.data) : []), [family.data]);
  const games = useMemo(
    () =>
      data && status === "ready" ? buildCatalog(data.games, items, data.events, shared) : null,
    [data, items, status, shared],
  );
  const events = useMemo(() => {
    const programs = new Set(data?.games.filter((game) => game.program).map((game) => game.appId));
    return (data?.events ?? []).filter(({ appId }) => !programs.has(appId));
  }, [data]);
  return {
    games,
    /** Ainda pode chegar um jogo que só a família tem. */
    waiting: family.status === "loading",
    /** Instalações só de jogos. */
    events,
    sync: data?.sync ?? null,
    sessions: items,
    signedOut: library.status === "out",
    failed: status === "error" || library.status === "error",
    retry: () => {
      if (status === "error") retry();
      if (library.status === "error") library.retry();
    },
  };
}
