"use client";

import { useMemo } from "react";

import { useFamily } from "@/features/family/data";
import { readGames } from "@/features/family/family";

import { buildCatalog } from "./catalog";
import { useLibrary } from "./library";

/** Todos os jogos conhecidos. Não espera as sessões: a biblioteca já traz o resumo delas. */
export function useCatalog() {
  const library = useLibrary();
  const { data } = library;
  // Opcional: enquanto carrega ou se falhar, a biblioteca aparece sem os jogos da família.
  const family = useFamily();
  const shared = useMemo(() => (family.data ? readGames(family.data) : []), [family.data]);
  const games = useMemo(
    () => data && buildCatalog(data.games, data.events, shared),
    [data, shared],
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
    signedOut: library.status === "out",
    failed: library.status === "error",
    retry: library.retry,
  };
}
