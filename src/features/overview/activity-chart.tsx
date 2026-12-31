"use client";

import { type KeyboardEvent, useState } from "react";

import { formatDuration } from "@/features/history/format";
import { cn } from "@/lib/utils";

import { type Bucket, countSessions, hourTicks } from "./stats";

/** Colunas de uma série só. Mouse, toque e setas do teclado mostram o valor de cada uma. */
export function ActivityChart({ buckets, unit }: { buckets: Bucket[]; unit: string }) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = hourTicks(Math.max(...buckets.map((bucket) => bucket.seconds)));
  const top = ticks.at(-1)! * 3600;
  const current = active === null ? null : buckets[active];

  function move(event: KeyboardEvent) {
    const last = buckets.length - 1;
    const from = active ?? last + 1;
    const next = {
      ArrowLeft: Math.max(0, from - 1),
      ArrowRight: Math.min(last, from + 1),
      Home: 0,
      End: last,
    }[event.key];
    if (event.key === "Escape") setActive(null);
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }

  return (
    <figure className="min-w-0">
      <div
        role="group"
        tabIndex={0}
        aria-label={`Horas jogadas por ${unit}. Use as setas para percorrer.`}
        onKeyDown={move}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
        className="relative ml-9 h-56 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background lg:h-64"
      >
        {ticks.map((hours) => (
          <div
            key={hours}
            aria-hidden
            className="absolute inset-x-0 border-t"
            style={{ bottom: `${((hours * 3600) / top) * 100}%` }}
          >
            <span className="absolute -left-9 w-7 -translate-y-1/2 text-right text-xs text-muted-foreground tabular-nums">
              {hours.toLocaleString("pt-BR")}h
            </span>
          </div>
        ))}
        <div aria-hidden className="absolute inset-0 flex">
          {buckets.map((bucket, index) => (
            <div
              key={bucket.key}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              className={cn(
                "flex h-full min-w-0 flex-1 items-end justify-center px-px",
                active === index && "bg-foreground/10",
              )}
            >
              <div
                className={cn(
                  "w-full max-w-6 rounded-t-sm bg-chart-1",
                  bucket.seconds && "min-h-0.5",
                )}
                style={{ height: `${(bucket.seconds / top) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <p aria-live="polite" className="sr-only">
          {current &&
            `${current.label}: ${current.seconds ? formatDuration(current.seconds) : "sem jogo"}, ${countSessions(current.sessions)}`}
        </p>
        {current && active !== null && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-md border bg-popover px-3 py-2 text-sm"
            style={{
              left: `clamp(3.5rem, ${((active + 0.5) / buckets.length) * 100}%, 100% - 5.5rem)`,
            }}
          >
            <p className="font-semibold">
              {current.seconds ? formatDuration(current.seconds) : "Sem jogo"}
            </p>
            <p className="text-muted-foreground first-letter:uppercase">{current.label}</p>
            {current.sessions > 0 && (
              <p className="text-muted-foreground">{countSessions(current.sessions)}</p>
            )}
          </div>
        )}
      </div>
      <div aria-hidden className="relative mt-2 ml-9 h-4 text-xs text-muted-foreground">
        {buckets.map(
          (bucket, index) =>
            bucket.tick && (
              <span
                key={bucket.key}
                className="absolute whitespace-nowrap"
                style={{ left: `${(index / buckets.length) * 100}%` }}
              >
                {bucket.tick}
              </span>
            ),
        )}
      </div>
      <table className="sr-only">
        <caption>Horas jogadas por {unit}</caption>
        <tbody>
          {buckets
            .filter((bucket) => bucket.seconds > 0)
            .map((bucket) => (
              <tr key={bucket.key}>
                <th scope="row">{bucket.label}</th>
                <td>{formatDuration(bucket.seconds)}</td>
                <td>{countSessions(bucket.sessions)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  );
}
