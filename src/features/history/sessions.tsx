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

import { api, ApiError, type PlaySession, type SessionPage } from "@/lib/api";

type Sessions = {
  /** Da mais nova para a mais antiga. Cresce até o status virar "ready". */
  items: PlaySession[];
  /** "out": a entrada da pessoa venceu. */
  status: "loading" | "ready" | "error" | "out";
  retry: () => void;
  /** Busca as sessões novas sem esconder as que já estão na tela. Se falhar, fica como estava. */
  refresh: () => Promise<void>;
};

const SessionsContext = createContext<(Sessions & { start: () => void }) | null>(null);

const fetchPage = (before: string | null) =>
  api<SessionPage>(before ? `/sessions?before=${before}` : "/sessions");

/**
 * Busca o histórico inteiro uma vez, página por página, e o divide entre as telas. Só começa quando
 * a primeira delas precisa: a Biblioteca, por exemplo, não usa as sessões.
 */
export function SessionsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<PlaySession[]>([]);
  const [status, setStatus] = useState<Sessions["status"]>("loading");
  const cursor = useRef<string | null>(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    try {
      do {
        const before = cursor.current;
        const page = await fetchPage(before);
        cursor.current = page.next;
        setItems((current) => (before ? [...current, ...page.items] : page.items));
      } while (cursor.current);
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

  const refresh = useCallback(async () => {
    // Ainda carregando ou com erro: o que falta já virá, ou a pessoa pede de novo.
    if (status !== "ready") return;
    try {
      let { items: fresh, next } = await fetchPage(null);
      const known = new Set(items.map(({ id }) => id));
      // A primeira página costuma bastar: dali para trás, o que já está na tela continua valendo.
      while (next && !known.has(fresh.at(-1)!.id)) {
        const page = await fetchPage(next);
        fresh = [...fresh, ...page.items];
        next = page.next;
      }
      const last = fresh.at(-1)?.id;
      const older = next ? items.slice(items.findIndex(({ id }) => id === last) + 1) : [];
      setItems([...fresh, ...older]);
    } catch {
      // A próxima volta à aba tenta de novo.
    }
  }, [items, status]);

  const value = useMemo(
    () => ({
      items,
      status,
      start,
      retry: () => {
        setStatus("loading");
        void load();
      },
      refresh,
    }),
    [items, status, start, load, refresh],
  );
  return <SessionsContext value={value}>{children}</SessionsContext>;
}

export function useSessions(): Sessions {
  const sessions = use(SessionsContext);
  if (!sessions) throw new Error("useSessions fora do SessionsProvider");
  const { start } = sessions;
  useEffect(() => start(), [start]);
  return sessions;
}
