"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Page, Section } from "@/features/shell/page";

import { Activity } from "./activity";
import { DayRow, HourRuler } from "./day-row";
import { type Day, formatDuration, groupByDay, toDate } from "./format";
import { LoadError, NoSessions } from "./messages";
import { useSessions } from "./sessions";

const DAYS_PER_STEP = 30;

function groupByMonth(days: Day[]) {
  const months: { key: string; label: string; days: Day[] }[] = [];
  for (const day of days) {
    const key = day.key.slice(0, 7);
    let month = months.at(-1);
    if (month?.key !== key) {
      const label = toDate(day.sessions[0]!.startedAt).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      });
      month = { key, label, days: [] };
      months.push(month);
    }
    month.days.push(day);
  }
  return months;
}

export function History() {
  const { items, status, retry } = useSessions();
  const [shown, setShown] = useState(DAYS_PER_STEP);
  const days = useMemo(() => groupByDay(items), [items]);
  const monthSeconds = useMemo(() => {
    const totals = new Map<string, number>();
    for (const day of days) {
      const key = day.key.slice(0, 7);
      totals.set(key, (totals.get(key) ?? 0) + day.seconds);
    }
    return totals;
  }, [days]);

  return (
    <Page title="Histórico">
      {status === "ready" && items.length === 0 && <NoSessions />}

      {status === "ready" && items.length > 0 && <Activity sessions={items} />}

      {days.length > 0 && (
        <Section
          id="sessoes"
          title="Sessões"
          about="Cada faixa é um dia, da meia-noite à meia-noite. O roxo marca quando você jogou."
        >
          {groupByMonth(days.slice(0, shown)).map((month) => (
            <section key={month.key} aria-labelledby={`mes-${month.key}`}>
              <div className="sticky top-0 z-10 flex flex-col gap-2 bg-background pt-4 pb-2">
                <div className="flex flex-wrap items-baseline gap-x-4">
                  <h3 id={`mes-${month.key}`} className="text-xl type-title first-letter:uppercase">
                    {month.label}
                  </h3>
                  {/* Só mostra o total quando o mês já chegou inteiro. */}
                  {(status === "ready" || month.key !== days.at(-1)?.key.slice(0, 7)) && (
                    <p className="text-sm text-muted-foreground">
                      {formatDuration(monthSeconds.get(month.key) ?? 0)}
                    </p>
                  )}
                </div>
                <HourRuler />
              </div>
              {month.days.map((day) => (
                <DayRow key={day.key} day={day} />
              ))}
            </section>
          ))}
        </Section>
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
      {days.length > shown && (
        <Button
          variant="secondary"
          size="lg"
          className="self-start"
          onClick={() => setShown((current) => current + DAYS_PER_STEP)}
        >
          Mostrar sessões mais antigas
        </Button>
      )}
    </Page>
  );
}
