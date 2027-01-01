import { expect, it } from "vitest";

import type { GroupResponse, Member } from "@/features/family/data";
import type { SharedGame } from "@/features/family/family";
import {
  buyText,
  chooseForGroup,
  commonGenres,
  commonText,
  copiesText,
  experienceText,
  groupSearches,
  isSilly,
  readPeople,
} from "@/features/family/group";
import type { ShopGame } from "@/features/shop/data";

// Pessoas e jogos fictícios.
const NOW = 1_800_000_000;
const [ACTION, RPG, COOP, RACING, FUNNY, MULTI] = [19, 122, 1685, 699, 4136, 3859];
const members: Member[] = ["Ana", "Bia", "Caio"].map((name, index) => ({
  steamId: String(index + 1),
  name,
  avatarUrl: null,
  joinedAt: null,
  me: index === 0,
}));
const shared = (appId: number, name: string, tags: number[], owners: number[], change = {}) =>
  ({
    appId,
    name,
    imageUrl: null,
    capsuleUrl: null,
    tags,
    kind: 0,
    modes: [],
    excluded: 0,
    minutes: null,
    lastPlayedAt: null,
    favorite: false,
    status: null,
    removed: false,
    owners: owners.map((id) => members[id - 1]!),
    mine: owners.includes(1),
    ...change,
  }) satisfies SharedGame;
const offer = (appId: number, name: string, tags: number[], change: Partial<ShopGame> = {}) =>
  ({
    appId,
    name,
    imageUrl: "x",
    bannerUrl: null,
    tags,
    releasedAt: 1,
    reviews: { positive: 90, count: 5000 },
    free: false,
    familySharing: true,
    price: { now: 5000, before: 5000, percent: 0, endsAt: null },
    ...change,
  }) satisfies ShopGame;
const row = (appId: number, players: string[], finished: string[] = []) => ({
  appId,
  name: `Jogo ${appId}`,
  imageUrl: null,
  tags: [ACTION],
  owners: [],
  players,
  finished,
});

const group: GroupResponse = {
  people: [
    { steamId: "1", games: 9, tags: [[ACTION, 1], [RPG, 0.8], [COOP, 0.5]] }, // prettier-ignore
    { steamId: "2", games: 9, tags: [[RPG, 1], [ACTION, 0.6], [COOP, 0.4], [RACING, 0.3]] }, // prettier-ignore
  ],
  games: [row(10, ["1", "2"], ["2"]), row(11, ["2"]), row(12, ["1"])],
};
const games = [
  shared(10, "Todos conhecem", [ACTION, RPG], [1]),
  shared(11, "Só Bia jogou", [ACTION, RPG, COOP], [2, 3]),
  shared(13, "Corrida", [RACING], [3]),
  shared(14, "Bagunça", [FUNNY, COOP], [1, 2]),
  shared(15, "Bloqueado", [ACTION, RPG], [1, 2], { excluded: 1 }),
  shared(16, "Removido", [ACTION, RPG], [1], { removed: true }),
];
const people = readPeople(group, members);
const choose = (store: ShopGame[], change: Partial<Parameters<typeof chooseForGroup>[0]> = {}) =>
  chooseForGroup({
    group,
    people,
    games,
    store,
    silly: [],
    known: [],
    removed: [],
    now: NOW,
    ...change,
  });
const ids = (list: { appId: number }[]) => list.map(({ appId }) => appId);

it("só entra na conta quem usa o site e já jogou o bastante", () => {
  expect(people.map(({ tags }) => tags !== null)).toEqual([true, true, false]);
  const little = { ...group, people: [group.people[0]!, { ...group.people[1]!, games: 2 }] };
  expect(readPeople(little, members).filter(({ tags }) => tags)).toHaveLength(1);
});

it("gênero comum é o que pesa para todos, e vira busca na loja", () => {
  // Corrida é só da Bia.
  expect(commonGenres(people)).toEqual([RPG, ACTION, COOP]);
  expect(groupSearches(people)).toEqual([
    [ACTION, RPG],
    [RPG, COOP],
  ]);
  expect(commonGenres(people.slice(0, 1))).toEqual([]);
  expect(groupSearches(people.slice(0, 1))).toEqual([]);
});

it("parados: a família tem, ninguém jogou, e com mais de uma cópia vem antes", () => {
  const parked = [
    ...games,
    shared(17, "Uma cópia", [ACTION, RPG], [2]),
    shared(18, "Duas cópias", [RACING], [1, 3]),
    shared(19, "Eu joguei", [ACTION], [1, 2], { minutes: 90 }),
  ];
  // Sem bloqueado, removido nem besta, e sem o que alguém já jogou.
  expect(ids(choose([], { games: parked }).unplayed)).toEqual([18, 17, 13]);
});

it("próximos saem da família: sem bloqueado, removido, besta nem o que todos já jogaram", () => {
  const { next, common } = choose([]);
  expect(ids(next)).toEqual([11]);
  expect(copiesText(next[0]!)).toBe("2 cópias: até 2 jogam juntos");
  expect(experienceText(next[0]!)).toBe("Bia já jogou");
  expect(ids(common).sort()).toEqual([10, 11, 14, 15]);
  expect(common[0]!.appId).toBe(10);
  expect(commonText(common[0]!, 2)).toBe("Todos já jogaram");
  expect(experienceText(common[0]!)).toBe("Bia já zerou");
  expect(
    commonText(
      common.find(({ appId }) => appId === 14)!,
      2,
    ),
  ).toBe("Você e Bia têm");
});

it("para comprar, só o que a Steam compartilha na família e ninguém tem", () => {
  const good = offer(50, "Bom para todos", [ACTION, RPG, COOP]);
  const { buy } = choose(
    [
      good,
      offer(51, "Não compartilha", [ACTION, RPG], { familySharing: false }),
      offer(52, "Lista antiga, sem a marca", [ACTION, RPG], { familySharing: undefined }),
      offer(53, "De graça", [ACTION, RPG], { free: true, price: null }),
      offer(54, "Sem preço no Brasil", [ACTION, RPG], { price: null }),
      offer(55, "Mal avaliado", [ACTION, RPG], { reviews: { positive: 50, count: 5000 } }),
      offer(56, "Todos conhecem Deluxe Edition", [ACTION, RPG]),
      offer(57, "Já é da Ana", [ACTION, RPG]),
      offer(58, "Ana tirou da biblioteca", [ACTION, RPG]),
      offer(59, "Besta à venda", [FUNNY, COOP]),
      offer(10, "Todos conhecem", [ACTION, RPG]),
      good,
    ],
    { known: [{ appId: 57, name: "Já é da Ana" }], removed: [58] },
  );
  expect(ids(buy)).toEqual([50]);
  expect(buyText(buy[0]!, commonGenres(people))).toBe(
    "RPG e Ação, que todos jogam. Dá para jogar junto",
  );
});

it("jogo besta é engraçado e em grupo, fica separado e também respeita a família", () => {
  expect(isSilly({ tags: [FUNNY, MULTI] })).toBe(true);
  expect(isSilly({ tags: [FUNNY, ACTION] })).toBe(false);
  expect(isSilly({ tags: [1, 2, 3, 4, 5, 6, 7, COOP, FUNNY] })).toBe(false);
  const silly = [
    offer(60, "Besta pago", [FUNNY, COOP]),
    offer(61, "Besta de graça", [FUNNY, MULTI], { free: true, price: null }),
    offer(62, "Besta sem família", [FUNNY, COOP], { familySharing: false }),
  ];
  const choice = choose([], { silly });
  expect(ids(choice.silly.ours)).toEqual([14]);
  expect(ids(choice.silly.buy)).toEqual([60]);
  expect(ids(choice.silly.free)).toEqual([61]);
  expect(ids(choice.buy)).toEqual([]);
  expect(ids(choice.next)).not.toContain(14);
});

it("com uma pessoa só, não fala em gosto do grupo, mas os Jogos Bestas continuam", () => {
  const alone = { ...group, people: group.people.slice(0, 1) };
  const choice = choose([offer(50, "Bom", [ACTION, RPG])], {
    group: alone,
    people: readPeople(alone, members),
    silly: [offer(60, "Besta pago", [FUNNY, COOP])],
  });
  expect(choice).toMatchObject({ genres: [], next: [], buy: [] });
  expect(ids(choice.silly.buy)).toEqual([60]);
});
