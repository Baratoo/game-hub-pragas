"use client";

import { useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { GameMenu } from "@/features/games/game-menu";
import { formatDate, formatDuration, formatHours } from "@/features/history/format";
import { countSessions, summarize, topGames } from "@/features/history/stats";
import { Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";

import { GoTo } from "./go-to";

const DAYS = 30;
const GAMES = 4;

/** O mês em um número e os últimos jogos. Gráfico e lista completa ficam no Histórico. */
export function HistorySummary({
  sessions,
  complete,
}: {
  sessions: PlaySession[];
  /** Todas as sessões já chegaram: antes disso, a soma sairia errada. */
  complete: boolean;
}) {
  const [now] = useState(() => Date.now() / 1000);
  const month = sessions.filter(({ startedAt }) => startedAt >= now - DAYS * 86_400);
  const total = summarize(month);
  const [top] = topGames(month, 1);
  // Cada jogo uma vez, pela última sessão: abrir o mesmo várias vezes não toma a lista.
  const latest = sessions
    .filter(({ appId }, index) => sessions.findIndex((other) => other.appId === appId) === index)
    .slice(0, GAMES);
  return (
    <Section
      id="historico"
      title="No seu Histórico"
      action={<GoTo href="/historico">Abrir o Histórico</GoTo>}
    >
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        {complete && (
          <div className="flex flex-col gap-1">
            <p className="text-4xl leading-none type-title xl:text-5xl">
              {formatHours(total.seconds)}
            </p>
            <p className="text-muted-foreground">
              em {countSessions(total.sessions)} nos últimos {DAYS} dias
            </p>
            {top && (
              <p className="relative truncate text-muted-foreground">
                Mais jogado:{" "}
                <span className="font-semibold text-foreground">
                  <GameLink game={top} />
                </span>
              </p>
            )}
          </div>
        )}
        <ul
          aria-label="Jogados por último"
          className="grid min-w-0 gap-x-10 gap-y-4 md:grid-cols-2 lg:col-start-2 3xl:grid-cols-4"
        >
          {latest.map((session) => (
            <GameMenu
              game={session}
              button="absolute top-1 left-1 z-10 size-8"
              key={session.id}
              className="group/game relative flex min-w-0 items-center gap-4"
            >
              <GameCover src={session.imageUrl} small className="w-28" />
              <div className="min-w-0 flex-1 text-sm text-muted-foreground">
                <h3 className="truncate text-base font-semibold text-foreground">
                  <GameLink game={session} />
                </h3>
                <p className="truncate tabular-nums">
                  {formatDate(session.startedAt)},{" "}
                  {formatDuration(session.endedAt - session.startedAt)}
                </p>
              </div>
            </GameMenu>
          ))}
        </ul>
      </div>
    </Section>
  );
}
