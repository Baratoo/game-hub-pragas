import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PlaySession } from "@/lib/api";

import { ActivityChart } from "./activity-chart";
import { activity, type Period, PERIODS } from "./stats";

const UNIT: Record<Period, string> = { "90d": "dia", "12m": "semana", all: "mês" };

export function PeriodToggle({
  label,
  period,
  onChange,
}: {
  label: string;
  period: Period;
  onChange: (period: Period) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      spacing={0}
      value={[period]}
      onValueChange={([value]) => value && onChange(value as Period)}
    >
      {Object.entries(PERIODS).map(([value, text]) => (
        <ToggleGroupItem key={value} value={value} className="h-9 px-3! sm:px-4!">
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Números ao lado do gráfico, os dois sobre as mesmas sessões. */
export function PeriodActivity({
  sessions,
  period,
  now,
  indicators,
}: {
  sessions: PlaySession[];
  period: Period;
  now: Date;
  indicators: [value: string, label: string][];
}) {
  if (sessions.length === 0) {
    return (
      <p className="text-muted-foreground">
        Nenhuma sessão em {PERIODS[period]}. Escolha um período maior.
      </p>
    );
  }
  return (
    <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
      <ul className="grid grid-cols-3 gap-4 lg:grid-cols-1 lg:gap-0 lg:divide-y">
        {indicators.map(([value, label]) => (
          <li key={label} className="flex flex-col gap-1 lg:justify-center lg:py-3 lg:first:pt-0">
            <span className="text-2xl leading-none type-title sm:text-3xl lg:text-4xl xl:text-5xl">
              {value}
            </span>
            <span className="text-sm text-muted-foreground">{label}</span>
          </li>
        ))}
      </ul>
      <ActivityChart key={period} buckets={activity(sessions, period, now)} unit={UNIT[period]} />
    </div>
  );
}
