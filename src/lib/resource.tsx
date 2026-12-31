"use client";

import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { api, ApiError } from "./api";

type Resource<T> = {
  data: T | null;
  /** "out": a entrada da pessoa venceu. */
  status: "loading" | "ready" | "error" | "out";
  retry: () => void;
  /** Busca de novo sem esconder o que já está na tela. Se falhar, fica como estava. */
  refresh: () => Promise<void>;
  change: (update: (data: T) => T) => void;
};

/** Resposta da API dividida entre as telas. Só é buscada quando a primeira delas precisa. */
export function createResource<T>(path: string) {
  const Context = createContext<(Resource<T> & { start: () => void }) | null>(null);

  function Provider({ children }: { children: ReactNode }) {
    const [data, setData] = useState<T | null>(null);
    const [status, setStatus] = useState<Resource<T>["status"]>("loading");
    const started = useRef(false);

    const load = useCallback(async () => {
      try {
        setData(await api<T>(path));
        setStatus("ready");
      } catch (error) {
        setStatus(error instanceof ApiError && error.status === 401 ? "out" : "error");
      }
    }, []);
    const start = useCallback(() => {
      if (started.current) return;
      started.current = true;
      void load();
    }, [load]);

    const value = useMemo(
      () => ({
        data,
        status,
        start,
        retry: () => {
          setStatus("loading");
          void load();
        },
        refresh: async () => {
          const fresh = await api<T>(path).catch(() => null);
          if (fresh) setData(fresh);
        },
        change: (update: (data: T) => T) => setData((current) => current && update(current)),
      }),
      [data, status, start, load],
    );
    return <Context value={value}>{children}</Context>;
  }

  function useResource(): Resource<T> {
    const resource = use(Context);
    if (!resource) throw new Error(`Sem provedor para ${path}`);
    const { start } = resource;
    useEffect(() => start(), [start]);
    return resource;
  }

  return [Provider, useResource] as const;
}
