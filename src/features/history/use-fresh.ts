"use client";

import { useEffect, useRef, useState } from "react";

import { useLibrary } from "@/features/games/library";

import { useSessions } from "./sessions";

/** Trocar de aba a toda hora não pode virar um pedido por troca. */
const WAIT = 60_000;

/**
 * Ao voltar para a aba, traz o que foi jogado nesse meio-tempo. As sessões vêm antes da biblioteca:
 * ao contrário, o último jogo apareceria por um instante sem a sessão dele.
 */
export function useFreshSessions() {
  const { refresh: refreshSessions } = useSessions();
  const { refresh: refreshLibrary } = useLibrary();
  const [opened] = useState(() => Date.now());
  const last = useRef(opened);
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible" || Date.now() - last.current < WAIT) return;
      last.current = Date.now();
      void refreshSessions().then(refreshLibrary);
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [refreshSessions, refreshLibrary]);
}
