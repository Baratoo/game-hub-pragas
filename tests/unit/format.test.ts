import { expect, it } from "vitest";

import {
  formatDay,
  formatDuration,
  formatRange,
  gamesOfDay,
  groupByDay,
  groupByMonth,
} from "@/features/history/format";
import { readRequest } from "@/features/pairing/request";
import type { PlaySession } from "@/lib/api";

// Horário local, para o teste valer em qualquer fuso.
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 4, day, hour, minute).getTime() / 1000;
const session = (startedAt: number, endedAt: number, endApprox = false): PlaySession => ({
  id: startedAt,
  appId: 1,
  name: "Jogo",
  imageUrl: null,
  startedAt,
  endedAt,
  source: "live",
  endApprox,
});

it("formata durações", () => {
  expect([20, 60, 3600, 5400].map(formatDuration)).toEqual(["1 min", "1 min", "1 h", "1 h 30 min"]);
});

it("mostra virada do dia e fim aproximado", () => {
  expect(formatRange(session(at(3, 20), at(3, 21, 5)))).toBe("20:00 até 21:05");
  expect(formatRange(session(at(3, 23), at(4, 1), true))).toBe(
    "23:00 até cerca de 01:00 do dia seguinte",
  );
});

it("agrupa pelo dia do início e soma o tempo", () => {
  const days = groupByDay([
    session(at(4, 10), at(4, 11)),
    session(at(3, 23), at(4, 1)),
    session(at(3, 8), at(3, 9)),
  ]);
  expect(days.map((day) => [day.key, day.seconds, day.sessions.length])).toEqual([
    ["2026-05-04", 3600, 1],
    ["2026-05-03", 10800, 2],
  ]);
});

it("soma por mês e junta as sessões do mesmo jogo no dia", () => {
  const other = { ...session(at(3, 12), at(3, 13)), appId: 2 };
  const last = session(at(3, 20), at(3, 21));
  const months = groupByMonth(
    groupByDay([last, other, session(at(3, 8), at(3, 10)), session(at(-2, 8), at(-2, 9))]),
  );
  expect(months.map((month) => [month.key, month.seconds, month.days.length])).toEqual([
    ["2026-05", 14_400, 1],
    ["2026-04", 3600, 1],
  ]);
  expect(gamesOfDay(months[0]!.days[0]!)).toEqual([
    { last, sessions: 2, seconds: 10_800 },
    { last: other, sessions: 1, seconds: 3600 },
  ]);
  expect(formatDay(last.startedAt)).toBe("3 mai");
});

it("só devolve o código para este computador", () => {
  const ok = { porta: "5000", desafio: "a".repeat(43), estado: "b".repeat(43) };
  const read = (change = {}) => readRequest(new URLSearchParams({ ...ok, ...change }));
  expect(read()?.returnUrl("x y")).toBe(`http://127.0.0.1:5000/?codigo=x%20y&estado=${ok.estado}`);
  for (const bad of [
    { porta: "80" },
    { porta: "5000@x.example" },
    { porta: "70000" },
    { desafio: "x" },
    { estado: "" },
  ]) {
    expect(read(bad)).toBeNull();
  }
});
