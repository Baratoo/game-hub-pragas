import { expect, it } from "vitest";

import { buildCatalog, selectGames } from "@/features/games/catalog";
import type { LocalGame } from "@/features/games/types";
import type { PlaySession } from "@/lib/api";

const local = (appId: number, name: string, change: Partial<LocalGame> = {}): LocalGame => ({
  appId,
  name,
  imageUrl: null,
  steamLocal: { minutes: 60, lastPlayedAt: 100, observedAt: 1 },
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  ...change,
});
const session = (id: number, appId: number, startedAt: number, seconds: number): PlaySession => ({
  id,
  appId,
  name: `Sessão ${appId}`,
  imageUrl: null,
  startedAt,
  endedAt: startedAt + seconds,
  source: "live",
  endApprox: false,
});
const event = { appId: 4, name: "Só instalado", imageUrl: null, kind: "installed", at: 1 } as const;
const place = { computer: "PC", sizeBytes: 1, license: null };

const games = buildCatalog(
  [
    local(1, "Ébano", { installed: [place] }),
    local(2, "banana", { steamLocal: { minutes: null, lastPlayedAt: null, observedAt: 1 } }),
  ],
  [session(2, 3, 5000, 7200), session(1, 1, 200, 1800)],
  [event],
);
const ids = (
  ...args: [string, "todos" | "instalados" | "familia", "recentes" | "horas" | "nome"]
) => selectGames(games, ...args).map((game) => game.appId);

it("junta as fontes sem somar o total da Steam com as sessões", () => {
  expect(games).toHaveLength(4);
  expect(games[0]).toMatchObject({
    steamSeconds: 3600,
    sessionSeconds: 1800,
    sessions: 1,
    lastPlayedAt: 2000,
  });
  // Desconhecido continua desconhecido, nunca zero.
  expect(games[1]).toMatchObject({ steamSeconds: null, sessions: 0, lastPlayedAt: null });
});

it("busca sem acento, filtra e ordena", () => {
  expect(ids("EBANO", "todos", "nome")).toEqual([1]);
  expect(ids("", "instalados", "nome")).toEqual([1]);
  expect(ids("", "familia", "nome")).toEqual([]);
  expect(ids("", "todos", "nome")).toEqual([2, 1, 3, 4]);
  expect(ids("", "todos", "recentes").slice(0, 2)).toEqual([3, 1]);
  expect(ids("", "todos", "horas").slice(0, 2)).toEqual([3, 1]);
});
