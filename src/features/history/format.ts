import type { PlaySession } from "@/lib/api";

export type Day = { key: string; label: string; seconds: number; sessions: PlaySession[] };

export type Month = { key: string; label: string; seconds: number; days: Day[] };

export const toDate = (seconds: number) => new Date(seconds * 1000);
export const dayKey = (seconds: number) => toDate(seconds).toLocaleDateString("sv-SE");

export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

const formatTime = (seconds: number) =>
  toDate(seconds).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function formatRange({ startedAt, endedAt, endApprox }: PlaySession): string {
  const nextDay = dayKey(startedAt) === dayKey(endedAt) ? "" : " do dia seguinte";
  return `${formatTime(startedAt)} até ${endApprox ? "cerca de " : ""}${formatTime(endedAt)}${nextDay}`;
}

/** Dia e mês curtos: "29 dez". */
export const formatDay = (seconds: number) =>
  toDate(seconds)
    .toLocaleDateString("pt-BR", { day: "numeric", month: "short" })
    .replace(" de ", " ")
    .replace(".", "");

export function formatDate(seconds: number): string {
  return toDate(seconds).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Só horas inteiras, para números de destaque: "1.234 h". Abaixo de uma hora, minutos. */
export function formatHours(seconds: number): string {
  if (seconds < 3600) return seconds > 0 ? formatDuration(seconds) : "0 h";
  return `${Math.round(seconds / 3600).toLocaleString("pt-BR")} h`;
}

/** Início e fim na régua de 24 horas do dia em que a sessão começou, de 0 a 1. */
export function dayPosition({ startedAt, endedAt }: PlaySession): { from: number; to: number } {
  const start = toDate(startedAt);
  const from = (start.getHours() * 60 + start.getMinutes()) / 1440;
  return { from, to: Math.min(1, from + (endedAt - startedAt) / 86_400) };
}

/** Agrupa pelo dia em que a sessão começou, no horário de quem está vendo. */
export function groupByDay(sessions: PlaySession[]): Day[] {
  const days: Day[] = [];
  for (const session of sessions) {
    const key = dayKey(session.startedAt);
    let day = days.at(-1);
    if (day?.key !== key) {
      const label = toDate(session.startedAt).toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      day = { key, label, seconds: 0, sessions: [] };
      days.push(day);
    }
    day.seconds += session.endedAt - session.startedAt;
    day.sessions.push(session);
  }
  return days;
}

export function groupByMonth(days: Day[]): Month[] {
  const months: Month[] = [];
  for (const day of days) {
    const key = day.key.slice(0, 7);
    let month = months.at(-1);
    if (month?.key !== key) {
      const label = toDate(day.sessions[0]!.startedAt).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      });
      month = { key, label, seconds: 0, days: [] };
      months.push(month);
    }
    month.seconds += day.seconds;
    month.days.push(day);
  }
  return months;
}

/** Os jogos do dia, do mais recente ao mais antigo, com a última sessão e a soma de cada um. */
export function gamesOfDay(day: Day) {
  const games = new Map<number, { last: PlaySession; sessions: number; seconds: number }>();
  for (const session of day.sessions) {
    const game = games.get(session.appId) ?? { last: session, sessions: 0, seconds: 0 };
    game.sessions += 1;
    game.seconds += session.endedAt - session.startedAt;
    games.set(session.appId, game);
  }
  return [...games.values()];
}
