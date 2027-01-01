"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { api, ApiError } from "@/lib/api";

import { type Game, summarizeLibrary } from "./catalog";
import { useLibrary } from "./library";
import type { SyncState, SyncStatus } from "./types";

/** A página pede sozinha, ao abrir ou ao voltar para ela, se a leitura tem mais de dez minutos. */
const STALE = 10 * 60;
/** Pedidos de conquistas por visita. Cada um lê poucos jogos, para caber no plano gratuito. */
const ROUNDS = 12;
/**
 * Quanto falta ler. As conquistas valem por dois: cada jogo lido pode entrar na fila dos finais, e a
 * conta precisa diminuir mesmo assim.
 */
const queueOf = ({ pendingAchievements, pendingEndings = 0 }: SyncStatus) =>
  pendingAchievements * 2 + pendingEndings;

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
export function formatAgo(seconds: number, now: number) {
  const minutes = Math.round((seconds - now) / 60);
  if (minutes > -1) return "agora";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -48 * 60) return relative.format(Math.round(minutes / 60), "hour");
  return relative.format(Math.round(minutes / 1440), "day");
}

const PRIVACY =
  "No seu perfil da Steam, abra Editar perfil, Configurações de privacidade, e deixe Detalhes do jogo como Público.";
/** O que aconteceu e o que fazer. Vale para a biblioteca e para as conquistas. */
export const problemText = (state: SyncState | null, what: string): string | null => {
  switch (state) {
    case "private":
      return `A Steam não mostrou ${what} porque o perfil está fechado. ${PRIVACY}`;
    case "not_owned":
      return `A Steam não mostra ${what} porque ele não está na sua conta.`;
    case "rejected":
      return `A Steam recusou a chave do site ao ler ${what}. Avise um dos responsáveis.`;
    case "limited":
      return `A Steam pediu uma pausa nas consultas. A leitura de ${what} continua sozinha mais tarde.`;
    case "unavailable":
      return `A Steam não respondeu ao ler ${what}. O site tenta de novo sozinho.`;
    case "not_configured":
      return `Falta ligar a leitura da conta Steam neste site para ver ${what}.`;
    default:
      return null;
  }
};

/** Pede a leitura da conta e atualiza a lista, sem esconder o que já está na tela. */
function useSteamSync(sync: SyncStatus) {
  const { configured, attemptedAt } = sync;
  const queue = queueOf(sync);
  const { refresh } = useLibrary();
  const [state, setState] = useState<"idle" | "running" | "failed">("idle");
  const [now, setNow] = useState(() => Date.now() / 1000);
  const askedAt = useRef(0);
  const filledAt = useRef(0);

  /** Lê as conquistas e os finais que faltam, aos poucos, enquanto a fila diminuir. */
  const fill = useCallback(
    async (waiting: number) => {
      filledAt.current = Date.now() / 1000;
      try {
        for (let round = 0; round < ROUNDS && waiting > 0; round += 1) {
          const next = await api<SyncStatus>("/library/achievements", { method: "POST" });
          await refresh();
          if (queueOf(next) >= waiting) return;
          waiting = queueOf(next);
        }
      } catch {
        // Sem aviso: a tarefa do servidor continua de onde parou.
      }
    },
    [refresh],
  );

  const run = useCallback(async () => {
    askedAt.current = Date.now() / 1000;
    setState("running");
    try {
      const next = await api<SyncStatus>("/library/sync", { method: "POST" });
      await refresh();
      void fill(queueOf(next));
    } catch (error) {
      // 429: outra aba ou a tarefa do servidor acabou de ler.
      if (!(error instanceof ApiError && error.status === 429)) {
        askedAt.current = 0;
        return setState("failed");
      }
    }
    setNow(Date.now() / 1000);
    setState("idle");
  }, [refresh, fill]);

  useEffect(() => {
    const check = () => {
      if (!configured || document.visibilityState !== "visible") return;
      const time = Date.now() / 1000;
      setNow(time);
      if (time - Math.max(attemptedAt ?? 0, askedAt.current) > STALE) void run();
      else if (time - filledAt.current > STALE) void fill(queue);
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [configured, attemptedAt, queue, run, fill]);

  return { state, now };
}

/** Discreto, ao lado da última leitura: o que já se sabe das conquistas. */
function AchievementsNote({ sync, games }: { sync: SyncStatus; games: Game[] }) {
  const { unlocked, complete, gamesWithProgress } = useMemo(() => summarizeLibrary(games), [games]);
  if (gamesWithProgress === 0) return null;
  const waiting = sync.pendingAchievements;
  return (
    <p className="text-sm text-muted-foreground tabular-nums sm:ml-auto">
      {unlocked.toLocaleString("pt-BR")} {unlocked === 1 ? "conquista" : "conquistas"}
      {complete > 0 && `, ${complete} ${complete === 1 ? "jogo completo" : "jogos completos"}`}
      {waiting > 0 && ` (${waiting === 1 ? "falta ler 1 jogo" : `faltam ler ${waiting} jogos`})`}
    </p>
  );
}

/** Quando a conta foi lida e o que impediu a leitura. A leitura é automática. */
export function SteamSync({ sync, games }: { sync: SyncStatus; games: Game[] }) {
  const { state, now } = useSteamSync(sync);
  const problem = sync.configured
    ? problemText(sync.library, "seus jogos")
    : "Falta ligar a leitura da conta Steam neste site. Por enquanto aparecem só os jogos vistos nos seus computadores.";
  const quiet = !problem && problemText(sync.achievements, "suas conquistas");
  return (
    <div className="flex flex-col gap-4">
      {sync.configured && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            {state === "running" && <Spinner aria-hidden />}
            {state === "running"
              ? "Lendo a conta Steam…"
              : state === "failed"
                ? "Não foi possível ler a conta Steam agora. O site tenta de novo sozinho."
                : sync.syncedAt
                  ? `Conta Steam lida ${formatAgo(sync.syncedAt, now)}.`
                  : "Conta Steam ainda não lida."}
          </p>
          <AchievementsNote sync={sync} games={games} />
        </div>
      )}
      {quiet && <p className="text-sm text-muted-foreground">{quiet}</p>}
      {problem && (
        <Alert>
          <AlertDescription className="text-base">
            {problem}
            {sync.syncedAt && " O que já foi lido continua aqui."}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
