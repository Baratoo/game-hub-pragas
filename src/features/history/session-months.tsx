"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { PlaySession } from "@/lib/api";

import { DayRow, HourRuler } from "./day-row";
import { formatDuration, groupByDay, groupByMonth } from "./format";

const DAYS_PER_STEP = 30;

/** Sessões de um jogo por mês e dia, com a faixa de 24 horas. Recebe o histórico completo. */
export function SessionMonths({ sessions }: { sessions: PlaySession[] }) {
  const [shown, setShown] = useState(DAYS_PER_STEP);
  const days = useMemo(() => groupByDay(sessions), [sessions]);
  const monthSeconds = useMemo(() => {
    const totals = new Map<string, number>();
    for (const day of days) {
      const key = day.key.slice(0, 7);
      totals.set(key, (totals.get(key) ?? 0) + day.seconds);
    }
    return totals;
  }, [days]);

  return (
    <div className="flex flex-col gap-5">
      {groupByMonth(days.slice(0, shown)).map((month) => (
        <section key={month.key} aria-labelledby={`mes-${month.key}`}>
          <div className="sticky top-16 z-10 flex flex-col gap-2 bg-background pt-4 pb-2">
            <div className="flex flex-wrap items-baseline gap-x-4">
              <h3 id={`mes-${month.key}`} className="text-xl type-title first-letter:uppercase">
                {month.label}
              </h3>
              <p className="text-sm text-muted-foreground">
                {formatDuration(monthSeconds.get(month.key) ?? 0)}
              </p>
            </div>
            <HourRuler />
          </div>
          {month.days.map((day) => (
            <DayRow key={day.key} day={day} />
          ))}
        </section>
      ))}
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
    </div>
  );
}
