import type { PlaySession } from "@/lib/api";
import { cn } from "@/lib/utils";

import { type Day, dayPosition, formatDay, formatDuration, formatRange, toDate } from "./format";

const SOURCE = { history: "Recuperada do histórico da Steam", live: "Registrada pelo coletor" };
const HOURS = [0, 6, 12, 18, 24];
/** Régua e dias usam a mesma grade, para as horas ficarem alinhadas. */
const GRID = "grid gap-x-8 gap-y-3 md:grid-cols-[8.5rem_minmax(0,1fr)]";

/** Horas do dia, uma vez no topo da lista. */
export function HourRuler({ children, className }: { children?: string; className?: string }) {
  return (
    <div className={cn(GRID, "items-end", className)}>
      <div className="empty:hidden md:empty:block">{children}</div>
      <div aria-hidden className="relative h-4 text-xs text-muted-foreground tabular-nums">
        {HOURS.map((hour) => (
          <span
            key={hour}
            className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            style={{ left: `${(hour / 24) * 100}%` }}
          >
            {hour}h
          </span>
        ))}
      </div>
    </div>
  );
}

/** O dia inteiro em uma faixa: cada trecho roxo é uma sessão. Os horários também estão em texto. */
function DayStrip({ sessions }: { sessions: PlaySession[] }) {
  return (
    <div aria-hidden className="relative h-3 overflow-hidden rounded-[2px] bg-secondary">
      {HOURS.slice(1, -1).map((hour) => (
        <span
          key={hour}
          className="absolute inset-y-0 w-px bg-background"
          style={{ left: `${(hour / 24) * 100}%` }}
        />
      ))}
      {sessions.map((session) => {
        const { from, to } = dayPosition(session);
        return (
          <span
            key={session.id}
            className="absolute inset-y-0 min-w-1 bg-chart-1"
            style={{ left: `${Math.min(from, 0.996) * 100}%`, width: `${(to - from) * 100}%` }}
          />
        );
      })}
    </div>
  );
}

function Source({ session }: { session: PlaySession }) {
  return (
    <p className="text-sm text-muted-foreground">
      {SOURCE[session.source]}
      {session.endApprox && ", com fim aproximado"}
    </p>
  );
}

const lengthOf = (session: PlaySession) => formatDuration(session.endedAt - session.startedAt);

/** Na página do jogo, capa e nome já estão no topo: a linha traz só a sessão. */
function SessionItem({ session }: { session: PlaySession }) {
  return (
    <li className="flex items-baseline justify-between gap-4">
      <div>
        <p className="tabular-nums">{formatRange(session)}</p>
        <Source session={session} />
      </div>
      <p className="shrink-0 font-semibold tabular-nums">{lengthOf(session)}</p>
    </li>
  );
}

export function DayRow({ day }: { day: Day }) {
  const { startedAt } = day.sessions[0]!;
  return (
    <section aria-label={day.label} className={cn(GRID, "border-t py-5")}>
      <header className="flex items-baseline justify-between gap-3 md:block">
        <h4 className="text-lg leading-tight type-title">{formatDay(startedAt)}</h4>
        <p className="text-sm text-muted-foreground">
          {toDate(startedAt).toLocaleDateString("pt-BR", { weekday: "long" })}
          <span className="md:hidden">, </span>
          <span className="whitespace-nowrap md:block">{formatDuration(day.seconds)}</span>
        </p>
      </header>
      <div className="flex min-w-0 flex-col gap-4">
        <DayStrip sessions={day.sessions} />
        <ul className="flex flex-col gap-3">
          {day.sessions.map((session) => (
            <SessionItem key={session.id} session={session} />
          ))}
        </ul>
      </div>
    </section>
  );
}
