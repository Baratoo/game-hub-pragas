import { dayKey, toDate } from "./format";
import type { PlaySession } from "@/lib/api";

export const PERIODS = { "90d": "90 dias", "12m": "12 meses", all: "Todo o período" } as const;
export type Period = keyof typeof PERIODS;

export type Bucket = {
  key: string;
  label: string;
  tick: string | null;
  seconds: number;
  sessions: number;
};
export type TopGame = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  seconds: number;
  sessions: number;
};

export const countSessions = (count: number) => `${count} ${count === 1 ? "sessão" : "sessões"}`;

const length = (session: PlaySession) => session.endedAt - session.startedAt;
const midnight = (date: Date, days = 0) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const monday = (date: Date) => midnight(date, -((date.getDay() + 6) % 7));
const month = (date: Date) => date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");

/** Primeiro instante do período. "12 meses" são 52 semanas inteiras, para casar com o gráfico. */
export function periodStart(period: Period, now: Date): Date {
  if (period === "90d") return midnight(now, -89);
  if (period === "12m") return midnight(monday(now), -51 * 7);
  return new Date(0);
}

export function inPeriod(sessions: PlaySession[], period: Period, now: Date): PlaySession[] {
  const start = periodStart(period, now).getTime() / 1000;
  return sessions.filter((session) => session.startedAt >= start);
}

export function summarize(sessions: PlaySession[]) {
  return {
    seconds: sessions.reduce((total, session) => total + length(session), 0),
    sessions: sessions.length,
    games: new Set(sessions.map((session) => session.appId)).size,
  };
}

/** Do mais jogado para o menos jogado, pelo tempo das sessões recebidas. */
export function topGames(sessions: PlaySession[], limit: number): TopGame[] {
  const games = new Map<number, TopGame>();
  for (const session of sessions) {
    const { appId, name, imageUrl } = session;
    const game = games.get(appId) ?? { appId, name, imageUrl, seconds: 0, sessions: 0 };
    game.seconds += length(session);
    game.sessions += 1;
    games.set(appId, game);
  }
  return [...games.values()].sort((a, b) => b.seconds - a.seconds).slice(0, limit);
}

/** A última sessão de cada jogo, do mais recente ao mais antigo. */
export function recentGames(sessions: PlaySession[], limit: number): PlaySession[] {
  const last = new Map<number, PlaySession>();
  for (const session of sessions) {
    if (!last.has(session.appId)) last.set(session.appId, session);
    if (last.size === limit) break;
  }
  return [...last.values()];
}

/**
 * Tempo por dia (90 dias), semana (12 meses) ou mês (tudo). Os intervalos sem jogo também
 * entram: buraco no gráfico é informação. A sessão conta inteira no dia em que começou.
 */
export function activity(sessions: PlaySession[], period: Period, now: Date): Bucket[] {
  const keyOf = (date: Date) =>
    period === "90d"
      ? dayKey(date.getTime() / 1000)
      : period === "12m"
        ? dayKey(monday(date).getTime() / 1000)
        : dayKey(new Date(date.getFullYear(), date.getMonth(), 1).getTime() / 1000);

  const oldest = sessions.at(-1);
  if (!oldest) return [];
  const first = toDate(oldest.startedAt);
  const start =
    period === "all"
      ? new Date(first.getFullYear(), first.getMonth(), 1)
      : periodStart(period, now);

  const buckets = new Map<string, Bucket>();
  for (let date = start; date <= now;) {
    const day = date.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
    const label =
      period === "all"
        ? date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
        : period === "12m"
          ? `semana de ${day}`
          : day;
    const opensMonth = period === "90d" ? date.getDate() === 1 : date.getDate() <= 7;
    const tick =
      period === "all"
        ? date.getMonth() % 3 === 0
          ? `${month(date)} ${String(date.getFullYear()).slice(2)}`
          : null
        : opensMonth
          ? month(date)
          : null;
    buckets.set(keyOf(date), { key: keyOf(date), label, tick, seconds: 0, sessions: 0 });
    date =
      period === "all"
        ? new Date(date.getFullYear(), date.getMonth() + 1, 1)
        : midnight(date, period === "12m" ? 7 : 1);
  }
  for (const session of sessions) {
    const bucket = buckets.get(keyOf(toDate(session.startedAt)));
    if (!bucket) continue;
    bucket.seconds += length(session);
    bucket.sessions += 1;
  }
  return [...buckets.values()];
}

/** Marcas do eixo em horas redondas: até quatro, começando do zero. */
export function hourTicks(maxSeconds: number): number[] {
  const hours = maxSeconds / 3600;
  const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].find((size) => hours / size <= 3) ?? 500;
  const count = Math.max(1, Math.ceil(hours / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
