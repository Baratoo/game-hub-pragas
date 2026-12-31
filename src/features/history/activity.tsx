"use client";

import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";

import { formatDate, formatDuration, formatHours } from "./format";
import { PeriodActivity, PeriodToggle } from "./period-activity";
import { inPeriod, type Period, recentGames, summarize, topGames } from "./stats";
import { TopGames } from "./top-games";

const TOP_GAMES = 9;
const RECENT_GAMES = 6;

/** Números, gráfico e jogos do histórico. Só aparece com todas as sessões carregadas. */
export function Activity({ sessions }: { sessions: PlaySession[] }) {
  const [period, setPeriod] = useState<Period>("12m");
  const [now] = useState(() => new Date());
  const selected = useMemo(() => inPeriod(sessions, period, now), [sessions, period, now]);
  const total = summarize(selected);
  return (
    <>
      <Section
        id="atividade"
        title="Atividade"
        action={
          <PeriodToggle
            label="Período dos números, do gráfico e dos mais jogados"
            period={period}
            onChange={setPeriod}
          />
        }
      >
        <PeriodActivity
          sessions={selected}
          period={period}
          now={now}
          indicators={[
            [formatHours(total.seconds), "jogadas"],
            [total.sessions.toLocaleString("pt-BR"), total.sessions === 1 ? "sessão" : "sessões"],
            [
              total.games.toLocaleString("pt-BR"),
              total.games === 1 ? "jogo registrado" : "jogos registrados",
            ],
          ]}
        />
      </Section>
      {selected.length > 0 && (
        <Section id="mais-jogados" title="Mais jogados">
          <TopGames games={topGames(selected, TOP_GAMES)} />
        </Section>
      )}
      <Section id="recentes" title="Jogados recentemente">
        <ul className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 2xl:grid-cols-6">
          {recentGames(sessions, RECENT_GAMES).map((session) => (
            <li
              key={session.appId}
              className="group/game relative flex min-w-0 flex-col gap-2 text-sm"
            >
              <GameCover src={session.imageUrl} className="w-full" />
              <div>
                <h3 className="truncate font-semibold" title={session.name ?? undefined}>
                  <GameLink game={session} />
                </h3>
                <p className="text-muted-foreground">
                  {formatDuration(session.endedAt - session.startedAt)} em{" "}
                  {formatDate(session.startedAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
