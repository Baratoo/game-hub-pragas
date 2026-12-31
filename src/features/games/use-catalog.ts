"use client";

import { useMemo } from "react";

import { useSessions } from "@/features/history/sessions";

import { buildCatalog } from "./catalog";
import { useLibrary } from "./library";

/** Todos os jogos conhecidos. Só fica pronto com as duas fontes completas. */
export function useCatalog() {
  const { items, status, retry } = useSessions();
  const library = useLibrary();
  const { data } = library;
  const games = useMemo(
    () => (data && status === "ready" ? buildCatalog(data.games, items, data.events) : null),
    [data, items, status],
  );
  return {
    games,
    events: data?.events ?? [],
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
