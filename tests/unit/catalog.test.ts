import { expect, it } from "vitest";

import { buildCatalog, selectGames, type View } from "@/features/games/catalog";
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
  favorite: false,
  status: null,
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
    local(2, "banana", {
      steamLocal: { minutes: null, lastPlayedAt: null, observedAt: 1 },
      favorite: true,
      status: "paused",
    }),
  ],
  [session(2, 3, 5000, 7200), session(1, 1, 200, 1800)],
  [event],
);
const all: View = { search: "", filter: "todos", status: "qualquer", order: "nome" };
const ids = (view: Partial<View>) =>
  selectGames(games, { ...all, ...view }).map((game) => game.appId);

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
  expect(ids({ search: "EBANO" })).toEqual([1]);
  expect(ids({ filter: "instalados" })).toEqual([1]);
  expect(ids({ filter: "familia" })).toEqual([]);
  expect(ids({})).toEqual([2, 1, 3, 4]);
  expect(ids({ order: "recentes" }).slice(0, 2)).toEqual([3, 1]);
  expect(ids({ order: "horas" }).slice(0, 2)).toEqual([3, 1]);
});

it("combina favorito e estado, sem oferecer escolha a jogo que o servidor não conhece", () => {
  expect(ids({ filter: "favoritos" })).toEqual([2]);
  expect(ids({ status: "paused" })).toEqual([2]);
  expect(ids({ filter: "instalados", status: "paused" })).toEqual([]);
  expect(ids({ status: "nenhum" })).toEqual([1, 3, 4]);
  expect(games.find((game) => game.appId === 2)?.canChoose).toBe(true);
  expect(games.find((game) => game.appId === 4)?.canChoose).toBe(false);
});
