import { GameCover } from "@/components/game-cover";
import type { PlaySession } from "@/lib/api";
import { cn } from "@/lib/utils";

import { type Day, dayPosition, formatDuration, formatRange, toDate } from "./format";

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

// Áreas: linha/coluna/linha final/coluna final. No celular, três linhas ao lado da capa.
function SessionItem({ session }: { session: PlaySession }) {
  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-x-4 lg:grid-cols-[7rem_minmax(0,1fr)_minmax(0,18rem)_7rem]">
      <GameCover
        src={session.imageUrl}
        className="w-full [grid-area:1/1/4/2] lg:[grid-area:1/1/3/2]"
      />
      <h4 className="truncate font-semibold [grid-area:1/2] lg:self-end">
        {session.name ?? `Jogo ${session.appId}`}
      </h4>
      <p className="text-right font-semibold tabular-nums [grid-area:1/3] lg:[grid-area:1/4/3/5]">
        {formatDuration(session.endedAt - session.startedAt)}
      </p>
      <p className="text-sm tabular-nums [grid-area:2/2/3/4] lg:text-base lg:[grid-area:1/3/3/4]">
        {formatRange(session)}
      </p>
      <p className="text-sm text-muted-foreground [grid-area:3/2/4/4] lg:self-start lg:[grid-area:2/2/3/3]">
        {SOURCE[session.source]}
        {session.endApprox && ", com fim aproximado"}
      </p>
    </li>
  );
}

export function DayRow({ day }: { day: Day }) {
  const date = toDate(day.sessions[0]!.startedAt);
  const part = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString("pt-BR", options);
  return (
    <section aria-label={day.label} className={cn(GRID, "border-t py-5")}>
      <header className="flex items-baseline justify-between gap-3 md:block">
        <h3 className="text-lg leading-tight type-title">
          {part({ day: "numeric", month: "short" }).replace(" de ", " ").replace(".", "")}
        </h3>
        <p className="text-sm text-muted-foreground">
          {part({ weekday: "long" })}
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
