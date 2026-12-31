"use client";

import { useMemo } from "react";

import { useSessions } from "@/features/history/sessions";

import { buildCatalog } from "./catalog";
import { useLocal } from "./local-data";

/** Todos os jogos conhecidos. Só fica pronto com as duas fontes completas. */
export function useCatalog() {
  const { items, status, retry } = useSessions();
  const local = useLocal();
  const { state } = local;
  const data = state.status === "ready" ? state.data : null;
  const games = useMemo(
    () => (data && status === "ready" ? buildCatalog(data.games, items, data.events) : null),
    [data, items, status],
  );
  return {
    games,
    events: data?.events ?? [],
    sessions: items,
    failed: status === "error" || state.status === "error",
    retry: () => {
      if (status === "error") retry();
      if (state.status === "error") local.retry();
    },
  };
}
