"use client";

import { useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { CollectorSilence } from "@/features/account/collector-silence";
import { Page, Section } from "@/features/shell/page";
import { cn } from "@/lib/utils";

import { Activity } from "./activity";
import { useGameSessions } from "./game-sessions";
import { LoadError, NoSessions, SignedOut } from "./messages";
import { SessionList } from "./session-list";
import { inPeriod, type Period, topGames } from "./stats";
import { TopGames } from "./top-games";
import { useFreshSessions } from "./use-fresh";

const TOP_GAMES = 5;

export function History() {
  const { items, status, retry } = useGameSessions();
  useFreshSessions();
  const [period, setPeriod] = useState<Period>("12m");
  const [now] = useState(() => new Date());
  const selected = useMemo(() => inPeriod(items, period, now), [items, period, now]);
  // Números e ranking só com todas as sessões: parciais sairiam errados.
  const complete = status === "ready" && items.length > 0;
  const ranked = complete && selected.length > 0;
  return (
    <Page title="Histórico">
      {status === "out" && <SignedOut />}
      <CollectorSilence />
      {status === "ready" && items.length === 0 && <NoSessions />}
      {complete && <Activity sessions={selected} period={period} now={now} onPeriod={setPeriod} />}
      {items.length > 0 && (
        <div
          className={cn("grid gap-10 lg:gap-16", ranked && "lg:grid-cols-[18rem_minmax(0,1fr)]")}
        >
          {ranked && (
            <Section id="mais-jogados" title="Mais jogados">
              <TopGames games={topGames(selected, TOP_GAMES)} />
            </Section>
          )}
          <Section
            id="sessoes"
            title="Sessões"
            about="Abra um jogo para ver cada sessão dele, com a origem do registro."
          >
            <SessionList sessions={items} complete={status === "ready"} />
          </Section>
        </div>
      )}
      {status === "loading" && (
        <div role="status" className="flex flex-col gap-4">
          <p className="text-muted-foreground">Carregando sessões…</p>
          {items.length === 0 && [0, 1, 2].map((row) => <Skeleton key={row} className="h-24" />)}
        </div>
      )}
      {status === "error" && (
        <LoadError title="Não foi possível carregar todas as sessões" onRetry={retry}>
          Sem o histórico completo, os números sairiam errados. Confira a internet e tente de novo.
        </LoadError>
      )}
    </Page>
  );
}
