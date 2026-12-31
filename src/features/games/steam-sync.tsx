"use client";

import { RefreshCwIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api, ApiError } from "@/lib/api";

import { type Game, summarizeLibrary } from "./catalog";
import { useLibrary } from "./library";
import type { SyncState, SyncStatus } from "./types";

/** A página pede sozinha quando a última leitura tem mais de uma hora. */
const STALE = 60 * 60;
/** O servidor busca capas e conquistas depois de responder: confere de novo em seguida. */
const FOLLOW_UP = 6_000;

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
  const { refresh } = useLibrary();
  const [state, setState] = useState<"idle" | "running" | "soon" | "failed">("idle");
  const [now, setNow] = useState(() => Date.now() / 1000);
  const asked = useRef(false);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);

  const run = useCallback(async () => {
    setState("running");
    try {
      await api("/library/sync", { method: "POST" });
      await refresh();
      setNow(Date.now() / 1000);
      setState("idle");
      later.current = setTimeout(() => void refresh(), FOLLOW_UP);
    } catch (error) {
      setState(error instanceof ApiError && error.status === 429 ? "soon" : "failed");
    }
  }, [refresh]);

  const { configured, attemptedAt } = sync;
  useEffect(() => {
    if (asked.current || !configured) return;
    asked.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pedido à API ao abrir a página
    if (Date.now() / 1000 - (attemptedAt ?? 0) > STALE) void run();
  }, [configured, attemptedAt, run]);
  useEffect(() => () => clearTimeout(later.current), []);

  return { state, run, now };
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

/** Quando a conta foi lida, o botão de atualizar e o que impediu a leitura. */
export function SteamSync({ sync, games }: { sync: SyncStatus; games: Game[] }) {
  const { state, run, now } = useSteamSync(sync);
  const running = state === "running";
  const problem = sync.configured
    ? problemText(sync.library, "seus jogos")
    : "Falta ligar a leitura da conta Steam neste site. Por enquanto aparecem só os jogos vistos nos seus computadores.";
  const quiet = !problem && problemText(sync.achievements, "suas conquistas");
  return (
    <div className="flex flex-col gap-4">
      {sync.configured && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="secondary" disabled={running} onClick={run}>
            {running ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <RefreshCwIcon aria-hidden data-icon="inline-start" />
            )}
            {running ? "Lendo a conta Steam…" : "Atualizar agora"}
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {state === "soon" && "Atualizada há pouco. Espere cinco minutos para pedir de novo. "}
            {state === "failed" && "O pedido não chegou ao servidor. Tente de novo. "}
            {(state === "idle" || running) &&
              (sync.syncedAt
                ? `Conta Steam lida ${formatAgo(sync.syncedAt, now)}. `
                : "Conta Steam ainda não lida. ")}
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
