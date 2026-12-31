"use client";

import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";

import { ActivityChart } from "./activity-chart";
import { formatDate, formatDuration, formatHours } from "./format";
import {
  activity,
  inPeriod,
  type Period,
  PERIODS,
  recentGames,
  summarize,
  topGames,
} from "./stats";
import { TopGames } from "./top-games";

const TOP_GAMES = 9;
const RECENT_GAMES = 6;
const UNIT: Record<Period, string> = { "90d": "dia", "12m": "semana", all: "mês" };

function Indicators({ sessions }: { sessions: PlaySession[] }) {
  const total = summarize(sessions);
  const items = [
    [formatHours(total.seconds), "jogadas"],
    [total.sessions.toLocaleString("pt-BR"), total.sessions === 1 ? "sessão" : "sessões"],
    [
      total.games.toLocaleString("pt-BR"),
      total.games === 1 ? "jogo registrado" : "jogos registrados",
    ],
  ];
  return (
    <ul className="grid grid-cols-3 gap-4 lg:grid-cols-1 lg:gap-0 lg:divide-y">
      {items.map(([value, label]) => (
        <li key={label} className="flex flex-col gap-1 lg:justify-center lg:py-3 lg:first:pt-0">
          <span className="text-3xl leading-none type-title lg:text-5xl">{value}</span>
          <span className="text-sm text-muted-foreground">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Números, gráfico e jogos do histórico. Só aparece com todas as sessões carregadas. */
export function Activity({ sessions }: { sessions: PlaySession[] }) {
  const [period, setPeriod] = useState<Period>("12m");
  const [now] = useState(() => new Date());
  const selected = useMemo(() => inPeriod(sessions, period, now), [sessions, period, now]);
  return (
    <>
      <Section
        id="atividade"
        title="Atividade"
        action={
          <ToggleGroup
            aria-label="Período dos números, do gráfico e dos mais jogados"
            variant="outline"
            spacing={0}
            value={[period]}
            onValueChange={([value]) => value && setPeriod(value as Period)}
          >
            {Object.entries(PERIODS).map(([value, label]) => (
              <ToggleGroupItem key={value} value={value} className="h-9 px-3! sm:px-4!">
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      >
        {selected.length > 0 ? (
          <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
            <Indicators sessions={selected} />
            <ActivityChart
              key={period}
              buckets={activity(selected, period, now)}
              unit={UNIT[period]}
            />
          </div>
        ) : (
          <p className="text-muted-foreground">
            Nenhuma sessão em {PERIODS[period]}. Escolha um período maior.
          </p>
        )}
      </Section>
      {selected.length > 0 && (
        <Section id="mais-jogados" title="Mais jogados">
          <TopGames games={topGames(selected, TOP_GAMES)} />
        </Section>
      )}
      <Section id="recentes" title="Jogados recentemente">
        <ul className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 2xl:grid-cols-6">
          {recentGames(sessions, RECENT_GAMES).map((session) => (
            <li key={session.appId} className="flex min-w-0 flex-col gap-2 text-sm">
              <GameCover src={session.imageUrl} className="w-full" />
              <div>
                <h3 className="truncate font-semibold" title={session.name ?? undefined}>
                  {session.name ?? `Jogo ${session.appId}`}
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
