import { expect, it } from "vitest";

import { dayPosition, formatHours } from "@/features/history/format";
import {
  activity,
  hourTicks,
  inPeriod,
  recentGames,
  summarize,
  topGames,
} from "@/features/history/stats";
import type { PlaySession } from "@/lib/api";

// Quinta-feira, no horário local, para o teste valer em qualquer fuso.
const now = new Date(2026, 11, 31, 15);
const session = (date: Date, hours: number, appId = 1): PlaySession => ({
  id: date.getTime() + appId,
  appId,
  name: `Jogo ${appId}`,
  imageUrl: null,
  startedAt: date.getTime() / 1000,
  endedAt: date.getTime() / 1000 + hours * 3600,
  source: "live",
  endApprox: false,
});
const today = session(new Date(2026, 11, 31, 10), 1);
const sunday = session(new Date(2026, 11, 27, 23), 2, 2);
const spring = session(new Date(2026, 2, 10, 8), 3);
const old = session(new Date(2025, 0, 5, 8), 4, 3);
const all = [today, sunday, spring, old];

it("separa as sessões de cada período", () => {
  expect(inPeriod(all, "90d", now)).toEqual([today, sunday]);
  expect(inPeriod(all, "12m", now)).toEqual([today, sunday, spring]);
  expect(inPeriod(all, "all", now)).toEqual(all);
  expect(summarize(all)).toEqual({ seconds: 36_000, sessions: 4, games: 3 });
});

it("o gráfico soma o mesmo que os indicadores em todo período, com os intervalos vazios", () => {
  for (const [period, size] of [
    ["90d", 90],
    ["12m", 52],
    ["all", 24],
  ] as const) {
    const sessions = inPeriod(all, period, now);
    const buckets = activity(sessions, period, now);
    expect(buckets).toHaveLength(size);
    expect(buckets.reduce((total, bucket) => total + bucket.seconds, 0)).toBe(
      summarize(sessions).seconds,
    );
  }
  // Domingo fica na semana anterior à de quinta.
  const weeks = activity([today, sunday], "12m", now);
  expect(weeks.slice(-2).map((week) => week.seconds)).toEqual([7200, 3600]);
  expect(activity([], "all", now)).toEqual([]);
});

it("ordena os jogos pelo tempo e respeita o limite", () => {
  expect(topGames(all, 2).map((game) => [game.appId, game.seconds, game.sessions])).toEqual([
    [1, 14_400, 2],
    [3, 14_400, 1],
  ]);
});

it("lista cada jogo uma vez, pela sessão mais recente", () => {
  expect(recentGames(all, 6)).toEqual([today, sunday, old]);
  expect(recentGames(all, 1)).toEqual([today]);
});

it("usa marcas redondas no eixo de horas", () => {
  expect(hourTicks(0)).toEqual([0, 0.5]);
  expect(hourTicks(3600 * 14)).toEqual([0, 5, 10, 15]);
  expect(hourTicks(3600 * 104)).toEqual([0, 50, 100, 150]);
});

it("posiciona a sessão na faixa do dia e corta na meia-noite", () => {
  expect(dayPosition(session(new Date(2026, 4, 3, 6), 6))).toEqual({ from: 0.25, to: 0.5 });
  expect(dayPosition(sunday).to).toBe(1);
  expect([0, 600, 3600 * 1234].map(formatHours)).toEqual(["0 h", "10 min", "1.234 h"]);
});
