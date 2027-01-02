import { expect, it } from "vitest";

import type { FamilyGame, FamilyResponse } from "@/features/family/data";
import { readGames } from "@/features/family/family";
import { readPeople } from "@/features/family/group";
import { choosePlays, wayText, wayToPlay } from "@/features/family/together";

// Pessoas e jogos fictícios.
const [RPG, HORROR] = [122, 1667];
const [SOLO, ONLINE, SPLIT, REMOTE] = [[], [1, 38], [24, 39], [44]];

const owned = (appId: number, owners: string[], change: Partial<FamilyGame> = {}): FamilyGame => ({
  appId,
  name: `Jogo ${appId}`,
  imageUrl: null,
  capsuleUrl: null,
  tags: [RPG],
  kind: 0,
  modes: ONLINE,
  owners,
  excluded: 0,
  minutes: null,
  lastPlayedAt: null,
  favorite: false,
  status: null,
  removed: false,
  ...change,
});
const setup = (list: FamilyGame[], ids = ["1", "2", "3"]) => {
  const family = {
    name: "Pragas",
    observedAt: 1,
    members: ["Ana", "Bia", "Caio"].map((name, index) => ({
      steamId: String(index + 1),
      name,
      avatarUrl: null,
      joinedAt: null,
      me: index === 0,
    })),
  };
  const response: FamilyResponse = { family, games: list };
  const members = family.members.filter(({ steamId }) => ids.includes(steamId));
  const tastes = ["1", "2"].map((steamId) => ({
    steamId,
    games: 9,
    tags: [[RPG, 1]] as [number, number][],
  }));
  return {
    games: readGames(response),
    members,
    people: readPeople({ people: tastes, games: [] }, members),
  };
};
const ids = (list: { appId: number }[]) => list.map(({ appId }) => appId);

it("diz se há cópia para cada um, se uma basta ou quantas faltam", () => {
  const way = (modes: number[] | null, owners: string[]) => {
    const { games, members } = setup([owned(1, owners, { modes })]);
    return wayToPlay(games[0]!, members);
  };
  expect(way(null, ["1"])).toBeNull();
  expect(way(SOLO, ["1", "2", "3"])).toBeNull();
  expect(way(ONLINE, ["1", "2", "3"])).toEqual({ kind: "copies", copies: 3 });
  expect(way(ONLINE, ["1"])).toEqual({ kind: "missing", copies: 1, missing: 2 });
  expect(way(SPLIT, ["1"])).toEqual({ kind: "screen", local: true, remote: false });
  expect(way([...ONLINE, ...REMOTE], ["2"])).toMatchObject({ kind: "screen", remote: true });
  // Três cópias não fazem um jogo só de tela dividida ser on-line.
  expect(way(SPLIT, ["1", "2", "3"])).toMatchObject({ kind: "screen" });
});

it("cópia de quem não vai jogar só vale quando o jogo é compartilhado", () => {
  const way = (excluded: number) => {
    const { games, members } = setup([owned(1, ["1", "3"], { excluded })], ["1", "2"]);
    return wayToPlay(games[0]!, members)?.kind;
  };
  expect(way(0)).toBe("copies");
  expect(way(1)).toBe("missing");
});

it("separa o que dá para jogar do que pede mais cópias, e o que combina vem antes", () => {
  const all = ["1", "2", "3"];
  const { games, people } = setup([
    owned(2, all, { tags: [HORROR] }),
    owned(1, all),
    owned(3, ["1", "2"]),
    owned(4, ["1"]),
    owned(5, all, { removed: true }),
    owned(6, all, { status: "dropped" }),
    owned(7, all, { kind: 6 }),
    owned(8, ["1"], { modes: null }),
    owned(9, ["1", "2"], { excluded: 1 }),
  ]);
  const plays = choosePlays(people, games);
  expect(ids(plays.ready)).toEqual([1, 2]);
  expect(ids(plays.almost)).toEqual([3, 4]);
  expect(plays.unread).toBe(1);
  // Sem o Caio, duas cópias bastam, também as do jogo bloqueado: cada um tem a sua.
  const two = setup(
    games.map((game) => ({ ...game, owners: game.owners.map(({ steamId }) => steamId) })),
    ["1", "2"],
  );
  expect(ids(choosePlays(two.people, two.games).ready).sort()).toEqual([1, 2, 3, 9]);
});

it("explica em português, no singular e no plural", () => {
  expect(wayText({ kind: "copies", copies: 3 })).toBe("3 cópias: uma para cada um");
  expect(wayText({ kind: "missing", copies: 1, missing: 1 })).toMatch(/^Falta 1 cópia /);
  expect(wayText({ kind: "missing", copies: 1, missing: 2 })).toMatch(/^Faltam 2 cópias /);
  expect(wayText({ kind: "screen", local: false, remote: true })).toContain("Remote Play");
});
