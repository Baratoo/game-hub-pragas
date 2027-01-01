import { Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";

import { formatHours } from "./format";
import { PeriodActivity, PeriodToggle } from "./period-activity";
import { type Period, summarize } from "./stats";

/** Números e gráfico do período. Recebe só as sessões dele. */
export function Activity({
  sessions,
  period,
  now,
  onPeriod,
}: {
  sessions: PlaySession[];
  period: Period;
  now: Date;
  onPeriod: (period: Period) => void;
}) {
  const total = summarize(sessions);
  return (
    <Section
      id="atividade"
      title="Atividade"
      action={
        <PeriodToggle
          label="Período dos números, do gráfico e dos mais jogados"
          period={period}
          onChange={onPeriod}
        />
      }
    >
      <PeriodActivity
        sessions={sessions}
        period={period}
        now={now}
        indicators={[
          [formatHours(total.seconds), "jogadas"],
          [total.sessions.toLocaleString("pt-BR"), total.sessions === 1 ? "sessão" : "sessões"],
          [total.games.toLocaleString("pt-BR"), total.games === 1 ? "jogo" : "jogos"],
        ]}
      />
    </Section>
  );
}
