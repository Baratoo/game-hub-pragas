import type { PlaySession } from "@/lib/api";

export type Day = { key: string; label: string; seconds: number; sessions: PlaySession[] };

const toDate = (seconds: number) => new Date(seconds * 1000);
const dayKey = (seconds: number) => toDate(seconds).toLocaleDateString("sv-SE");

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

export function formatDate(seconds: number): string {
  return toDate(seconds).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
