"use client";

import { ChevronDownIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { GameMenu } from "@/features/games/game-menu";
import { Button } from "@/components/ui/button";
import type { PlaySession } from "@/lib/api";
import { cn } from "@/lib/utils";

import {
  type Day,
  formatDay,
  formatDuration,
  formatHours,
  formatRange,
  gamesOfDay,
  groupByDay,
  groupByMonth,
  type Month,
  toDate,
} from "./format";
import { countSessions } from "./stats";

const MONTHS_PER_STEP = 6;
/** Dias visíveis ao abrir um mês. O resto vem com um clique. */
const FIRST_DAYS = 7;

/** Um jogo por linha, mesmo aberto várias vezes no dia. Cada sessão está na página do jogo. */
function DayGames({ day }: { day: Day }) {
  const { startedAt } = day.sessions[0]!;
  return (
    <section
      aria-label={day.label}
      className="grid gap-x-6 gap-y-3 border-t py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)]"
    >
      <h4 className="flex items-baseline gap-2 font-semibold sm:block">
        {formatDay(startedAt)}
        <span className="text-sm font-normal text-muted-foreground sm:block">
          {toDate(startedAt).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}
        </span>
      </h4>
      <ul className="flex min-w-0 flex-col gap-3">
        {gamesOfDay(day).map(({ last, sessions, seconds }) => (
          <GameMenu
            game={last}
            button="absolute top-1 left-1 z-10 size-8"
            key={last.appId}
            className="group/game relative flex min-w-0 items-center gap-3 sm:gap-4"
          >
            <GameCover src={last.imageUrl} small className="w-20 shrink-0" />
            <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-6">
              <h5 className="truncate font-semibold sm:flex-1">
                <GameLink game={last} />
              </h5>
              <p className="truncate text-sm text-muted-foreground tabular-nums">
                {sessions === 1 ? formatRange(last) : countSessions(sessions)}
              </p>
            </div>
            <p className="shrink-0 text-right text-sm font-semibold whitespace-nowrap tabular-nums sm:w-24 sm:text-base">
              {formatDuration(seconds)}
            </p>
          </GameMenu>
        ))}
      </ul>
    </section>
  );
}

function MonthGroup({
  month,
  total,
  startOpen,
}: {
  month: Month;
  /** Falso enquanto ainda podem chegar sessões deste mês: a soma sairia errada. */
  total: boolean;
  startOpen: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const [all, setAll] = useState(false);
  const days = all ? month.days : month.days.slice(0, FIRST_DAYS);
  const more = month.days.length - days.length;
  const id = `mes-${month.key}`;
  return (
    <section aria-labelledby={id} className="border-t first:border-t-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-3 rounded-sm py-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-5 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
              !open && "-rotate-90",
            )}
          />
          <span id={id} className="flex-1 text-lg type-title first-letter:uppercase">
            {month.label}
          </span>
          {total && (
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {formatHours(month.seconds)}
            </span>
          )}
        </button>
      </h3>
      {open && (
        <div className="pb-4">
          {days.map((day) => (
            <DayGames key={day.key} day={day} />
          ))}
          {more > 0 && (
            <Button variant="secondary" onClick={() => setAll(true)}>
              {more === 1 ? "Mostrar mais 1 dia" : `Mostrar mais ${more} dias`}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

/** Todas as sessões, em meses que abrem e fecham. Só o mais recente começa aberto. */
export function SessionList({
  sessions,
  complete,
}: {
  sessions: PlaySession[];
  /** Todas as sessões já chegaram. */
  complete: boolean;
}) {
  const [shown, setShown] = useState(MONTHS_PER_STEP);
  const months = useMemo(() => groupByMonth(groupByDay(sessions)), [sessions]);
  return (
    <div className="flex flex-col">
      {months.slice(0, shown).map((month, index) => (
        <MonthGroup
          key={month.key}
          month={month}
          total={complete || index < months.length - 1}
          startOpen={index === 0}
        />
      ))}
      {months.length > shown && (
        <Button
          variant="secondary"
          size="lg"
          className="mt-4 self-start"
          onClick={() => setShown((current) => current + MONTHS_PER_STEP)}
        >
          Mostrar meses mais antigos
        </Button>
      )}
    </div>
  );
}
