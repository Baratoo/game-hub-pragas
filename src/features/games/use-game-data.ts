"use client";

import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api";

/** Dado que só a página de um jogo usa. Troque a "key" do componente ao trocar de jogo. */
export function useGameData<T>(path: string) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; data: T | null }>({
    status: "loading",
    data: null,
  });
  const load = useCallback(
    () =>
      api<T>(path).then(
        (data) => setState({ status: "ready", data }),
        () => setState({ status: "error", data: null }),
      ),
    [path],
  );
  useEffect(() => void load(), [load]);
  return {
    ...state,
    retry: () => {
      setState({ status: "loading", data: null });
      void load();
    },
  };
}
export type GameData<T> = ReturnType<typeof useGameData<T>>;
