import { expect, it } from "vitest";

import type { FamilyResponse } from "@/features/family/data";
import {
  INITIAL_VIEW,
  readGames,
  readView,
  selectGames,
  summarizeFamily,
  writeView,
} from "@/features/family/family";

const game = (appId: number, name: string, owners: string[], change = {}) => ({
  appId,
  name,
  imageUrl: null,
  capsuleUrl: null,
  tags: [],
  kind: 0,
  owners,
  excluded: 0,
  minutes: null,
  lastPlayedAt: null,
  favorite: false,
  status: null,
  removed: false,
  ...change,
});
const data: FamilyResponse = {
  family: {
    name: "Pragas",
    observedAt: 1,
    members: ["1", "2", "3"].map((steamId) => ({
      steamId,
      name: `M${steamId}`,
      avatarUrl: null,
      joinedAt: null,
      me: steamId === "1",
    })),
  },
  games: [
    game(10, "Órbita", ["2"], { minutes: 30, lastPlayedAt: 5 }),
    game(20, "Bola", ["3", "1"]),
    game(30, "Arco", ["1"]),
    game(40, "Bloqueado", ["2"], { excluded: 1 }),
    game(50, "Programa", ["2"], { kind: 6 }),
    game(60, "De quem saiu", ["9"]),
  ],
};
const games = readGames(data);
const ids = (view: Partial<typeof INITIAL_VIEW>) =>
  selectGames(games, { ...INITIAL_VIEW, ...view }).map((item) => item.appId);

it("conta por dono só com membros atuais, sem programas nem bloqueados", () => {
  const total = summarizeFamily(games);
  expect(total).toMatchObject({ shared: 3, borrowed: 1, repeated: 1, copies: 4, blocked: 1 });
  expect(total.byOwner.get("1")).toEqual({ shared: 2, only: 1 });
  expect(total.byOwner.get("2")).toEqual({ shared: 1, only: 1 });
  expect(total.byOwner.has("9")).toBe(false);
});

it("filtra, busca sem acento e ordena", () => {
  expect(ids({})).toEqual([30, 20, 10]);
  expect(ids({ show: "emprestados" })).toEqual([10]);
  expect(ids({ show: "meus" })).toEqual([30, 20]);
  expect(ids({ show: "repetidos" })).toEqual([20]);
  expect(ids({ show: "jogados" })).toEqual([10]);
  expect(ids({ show: "bloqueados" })).toEqual([40]);
  expect(ids({ owner: "3" })).toEqual([20]);
  expect(ids({ search: "orbita" })).toEqual([10]);
  expect(ids({ order: "copias" })[0]).toBe(20);
  expect(ids({ order: "horas" })[0]).toBe(10);
});

it("guarda a escolha no endereço e ignora valor desconhecido", () => {
  const view = { search: "a b", owner: "2", show: "meus", order: "copias" } as const;
  expect(readView(new URLSearchParams(writeView(view)))).toEqual(view);
  expect(writeView(INITIAL_VIEW)).toBe("");
  expect(readView(new URLSearchParams("mostrar=toString&ordem=x"))).toEqual(INITIAL_VIEW);
});
