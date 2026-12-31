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

import { api, type PlaySession, type SessionPage } from "@/lib/api";

type Sessions = {
  /** Da mais nova para a mais antiga. Cresce até o status virar "ready". */
  items: PlaySession[];
  status: "loading" | "ready" | "error";
  retry: () => void;
};

const SessionsContext = createContext<Sessions | null>(null);

/** Busca o histórico inteiro uma vez, página por página, e o divide entre as telas. */
export function SessionsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<PlaySession[]>([]);
  const [status, setStatus] = useState<Sessions["status"]>("loading");
  const cursor = useRef<string | null>(null);

  const load = useCallback(async (signal: { stopped: boolean }) => {
    try {
      do {
        const before = cursor.current;
        const page = await api<SessionPage>(before ? `/sessions?before=${before}` : "/sessions");
        if (signal.stopped) return;
        cursor.current = page.next;
        setItems((current) => (before ? [...current, ...page.items] : page.items));
      } while (cursor.current);
      setStatus("ready");
    } catch {
      if (!signal.stopped) setStatus("error");
    }
  }, []);

  useEffect(() => {
    const signal = { stopped: false };
    void load(signal);
    return () => {
      signal.stopped = true;
    };
  }, [load]);

  const value = useMemo(
    () => ({
      items,
      status,
      retry: () => {
        setStatus("loading");
        void load({ stopped: false });
      },
    }),
    [items, status, load],
  );
  return <SessionsContext value={value}>{children}</SessionsContext>;
}

export function useSessions(): Sessions {
  const sessions = use(SessionsContext);
  if (!sessions) throw new Error("useSessions fora do SessionsProvider");
  return sessions;
}
