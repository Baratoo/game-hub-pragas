"use client";

import { useEffect, useRef, useState } from "react";

import { api } from "./api";

/** Limite de pedidos por visita. */
const ROUNDS = 45;
/** De quantos em quantos pedidos a tela mostra o que já chegou. */
const SHOW_EVERY = 4;

/**
 * O servidor lê a Steam um pouco por pedido, para caber no plano gratuito. Repete enquanto faltar algo
 * e atualiza a tela no caminho. Uma falha encerra a leitura e mantém o que já havia.
 */
export function useSteps(path: string, pending: number, refresh: () => Promise<void>) {
  const [ended, setEnded] = useState<"ready" | "failed" | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (pending === 0 || started.current) return;
    started.current = true;
    const run = async () => {
      try {
        for (let round = 1; round <= ROUNDS; round += 1) {
          const { pending: left } = await api<{ pending: number }>(path, { method: "POST" });
          if (left === 0) break;
          if (round % SHOW_EVERY === 0) await refresh();
        }
        await refresh();
        setEnded("ready");
      } catch {
        await refresh();
        setEnded("failed");
      }
    };
    void run();
  }, [path, pending, refresh]);
  return ended ?? (pending > 0 ? "running" : "ready");
}
