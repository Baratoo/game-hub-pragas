"use client";

import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { api } from "@/lib/api";

import type { LocalResponse } from "./types";

type State = { status: "idle" | "loading" | "error" } | { status: "ready"; data: LocalResponse };
type Local = { state: State; load: () => void };

const LocalContext = createContext<Local | null>(null);

/** Guarda a resposta de /api/local entre as telas. Só busca quando uma delas precisa. */
export function LocalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "idle" });
  const load = useCallback(() => {
    setState({ status: "loading" });
    api<LocalResponse>("/local").then(
      (data) => setState({ status: "ready", data }),
      () => setState({ status: "error" }),
    );
  }, []);
  const value = useMemo(() => ({ state, load }), [state, load]);
  return <LocalContext value={value}>{children}</LocalContext>;
}

export function useLocal() {
  const local = use(LocalContext);
  if (!local) throw new Error("useLocal fora do LocalProvider");
  const { state, load } = local;
  const idle = state.status === "idle";
  useEffect(() => {
    if (idle) load();
  }, [idle, load]);
  return { state, retry: load };
}
