"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DayRow, HourRuler } from "@/features/history/day-row";
import {
  formatDate,
  formatDuration,
  formatHours,
  formatRange,
  groupByDay,
} from "@/features/history/format";
import { LoadError, NoSessions } from "@/features/history/messages";
import { useSessions } from "@/features/history/sessions";
import { Page, Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";

import { ActivityChart } from "./activity-chart";
import { activity, inPeriod, type Period, PERIODS, summarize, topGames } from "./stats";
import { TopGames } from "./top-games";

const RECENT_DAYS = 5;
const TOP_GAMES = 9;
const UNIT: Record<Period, string> = { "90d": "dia", "12m": "semana", all: "mês" };

function LastSession({ session }: { session: PlaySession }) {
  return (
    <section
      aria-labelledby="ultima-sessao"
      className="flex flex-col overflow-hidden rounded-lg bg-card lg:flex-row lg:items-center"
    >
      <GameCover
        src={session.imageUrl}
        priority
        className="w-full rounded-none lg:w-2/5 xl:w-[28.75rem]"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 sm:p-6 xl:px-10">
        <h2 id="ultima-sessao" className="text-sm text-brand-text">
          Última sessão
        </h2>
        <p className="text-3xl leading-none type-title wrap-break-word xl:text-5xl">
          {session.name ?? `Jogo ${session.appId}`}
        </p>
        <p className="text-muted-foreground lg:text-lg">
          <span className="font-semibold text-foreground">
            {formatDuration(session.endedAt - session.startedAt)}
          </span>{" "}
          em {formatDate(session.startedAt)}, {formatRange(session)}
        </p>
      </div>
    </section>
  );
}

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

export function Overview() {
  const { items, status, retry } = useSessions();
  const [period, setPeriod] = useState<Period>("12m");
  const [now] = useState(() => new Date());
  const selected = useMemo(() => inPeriod(items, period, now), [items, period, now]);
  const last = items[0];

  if (status === "ready" && !last) {
    return (
      <Page title="Visão geral">
        <NoSessions />
      </Page>
    );
  }

  return (
    <Page title="Visão geral">
      {last && <LastSession session={last} />}
      {status === "loading" && (
        <div role="status" className="flex flex-col gap-8">
          <span className="sr-only">Carregando sessões…</span>
          {!last && <Skeleton className="h-52" />}
          <Skeleton className="h-72" />
          <Skeleton className="h-64" />
        </div>
      )}
      {status === "error" && (
        <LoadError title="Não foi possível carregar todas as sessões" onRetry={retry}>
          Sem o histórico completo, os números sairiam errados. Confira a internet e tente de novo.
        </LoadError>
      )}
      {status === "ready" && (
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
                  <ToggleGroupItem key={value} value={value} className="h-9 px-4!">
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
          <Section
            id="ultimos-dias"
            title="Últimos dias com jogo"
            action={
              <Link
                href="/historico"
                prefetch={false}
                className={buttonVariants({ variant: "secondary" })}
              >
                Ver histórico completo
              </Link>
            }
          >
            <div>
              <HourRuler className="pb-2" />
              {groupByDay(items)
                .slice(0, RECENT_DAYS)
                .map((day) => (
                  <DayRow key={day.key} day={day} />
                ))}
            </div>
          </Section>
        </>
      )}
    </Page>
  );
}
