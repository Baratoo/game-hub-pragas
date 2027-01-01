import { expect, it } from "vitest";

import {
  buildCatalog,
  fromFamilyLink,
  INITIAL_VIEW,
  isNeverPlayed,
  readView,
  selectGames,
  summarizeLibrary,
  type View,
  writeView,
} from "@/features/games/catalog";
import { mergeAchievements } from "@/features/games/game-achievements";
import { mayBeFinished, situationOf, statusOf, unfinished } from "@/features/games/library";
import type { LocalGame } from "@/features/games/types";
import { readGames } from "@/features/family/family";

const local = (appId: number, name: string, change: Partial<LocalGame> = {}): LocalGame => ({
  appId,
  name,
  imageUrl: null,
  capsuleUrl: null,
  owned: null,
  addedAt: null,
  program: false,
  tags: [],
  achievements: null,
  steamApi: null,
  steamLocal: { minutes: 60, lastPlayedAt: 100, observedAt: 1 },
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  ...change,
});
const event = { appId: 4, name: "Só instalado", imageUrl: null, kind: "installed", at: 1 } as const;
const place = { computer: "PC", sizeBytes: 1, license: null };

const games = buildCatalog(
  [
    local(1, "Ébano", {
      installed: [place],
      collector: { sessions: 1, seconds: 1800, lastPlayedAt: 2000 },
    }),
    local(2, "banana", {
      steamLocal: { minutes: null, lastPlayedAt: null, observedAt: 1 },
      favorite: true,
      status: "paused",
    }),
    // A Steam não informa nada deste: só há as sessões do coletor.
    local(3, "Sessão 3", {
      steamLocal: null,
      collector: { sessions: 1, seconds: 7200, lastPlayedAt: 12_200 },
    }),
  ],
  [event],
);
const all: View = { ...INITIAL_VIEW, order: "nome" };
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
  expect(games[2]).toMatchObject({ steamSeconds: null, sessionSeconds: 7200, sessions: 1 });
});

it("busca sem acento, filtra e ordena", () => {
  expect(ids({ search: "EBANO" })).toEqual([1]);
  expect(ids({ only: ["instalados"] })).toEqual([1]);
  expect(ids({ origin: ["familia"] })).toEqual([]);
  expect(ids({})).toEqual([2, 1, 3, 4]);
  expect(ids({ order: "recentes" }).slice(0, 2)).toEqual([3, 1]);
  expect(ids({ order: "horas" }).slice(0, 2)).toEqual([3, 1]);
  // Sem tempo informado, vai para o fim: não é o menos jogado.
  expect(ids({ order: "menos" })).toEqual([1, 3, 2, 4]);
});

it("combina favorito e estado, sem oferecer escolha a jogo que o servidor não conhece", () => {
  expect(ids({ only: ["favoritos"] })).toEqual([2]);
  expect(ids({ only: ["favoritos", "instalados"] })).toEqual([]);
  expect(ids({ status: ["paused"] })).toEqual([2]);
  expect(ids({ only: ["instalados"], status: ["paused"] })).toEqual([]);
  expect(ids({ status: ["nenhum"] })).toEqual([1, 3, 4]);
  expect(games.find((game) => game.appId === 2)?.canChoose).toBe(true);
  expect(games.find((game) => game.appId === 4)?.canChoose).toBe(false);
});

it("o fim da campanha vale como finalizado quando a pessoa não escolheu outro estado", () => {
  const ended = (appId: number, counts: boolean, status: LocalGame["status"] = null) =>
    local(appId, `Jogo ${appId}`, { status, campaignEnd: { at: 50, counts } });
  const list = [ended(1, true), ended(2, false, "paused"), local(3, "Sem prova"), ended(4, true, "playing")]; // prettier-ignore
  expect(list.map(statusOf)).toEqual(["finished", "paused", null, "finished"]);
  expect(unfinished(list).map((game) => game.appId)).toEqual([2, 3]);
  const catalog = buildCatalog(list);
  const found = (status: string) =>
    selectGames(catalog, { ...all, status: [status] as View["status"] }).map((game) => game.appId);
  expect(found("finished")).toEqual([1, 4]);
  expect(found("nenhum")).toEqual([3]);
  expect(summarizeLibrary(catalog)).toMatchObject({ finished: 2 });
});

it("separa zerado, falta terminar e sem confirmação, e só pergunta quando há pista", () => {
  const most = { unlocked: 37, total: 44 };
  const list = [
    local(1, "Zerado", { campaignEnd: { at: 50, counts: true }, hasEnding: true }),
    local(2, "Tem final", { hasEnding: true, achievements: most }),
    local(3, "Quase tudo", { hasEnding: false, achievements: most }),
    local(4, "Pouco", { hasEnding: false, achievements: { unlocked: 10, total: 44 } }),
    local(5, "Poucas conquistas", { hasEnding: false, achievements: { unlocked: 5, total: 6 } }),
    local(6, "Não lido", { hasEnding: null, achievements: most }),
    local(7, "Respondido", { hasEnding: false, achievements: most, status: "playing" }),
    local(8, "Largado", { hasEnding: false, achievements: most, status: "dropped" }),
    local(9, "Nunca jogado", { steamLocal: null }),
    local(10, "Programa", { program: true, hasEnding: false, achievements: most }),
  ];
  const found = (situation: string | null) =>
    list.filter((game) => situationOf(game) === situation).map((game) => game.appId);
  expect(found("finished")).toEqual([1]);
  expect(found("playing")).toEqual([2, 7]);
  expect(found("unconfirmed")).toEqual([3, 4, 5, 6]);
  expect(found(null)).toEqual([8, 9, 10]);
  expect(list.filter(mayBeFinished).map((game) => game.appId)).toEqual([3]);
  const view = { ...all, campaign: ["unconfirmed"] };
  expect(selectGames(buildCatalog(list), view)).toHaveLength(4);
  expect(writeView(view)).toContain("campanha=unconfirmed");
});

const steamApi = (minutes: number | null, recentMinutes: number | null = null) => ({
  minutes,
  recentMinutes,
  lastPlayedAt: minutes ? 500 : null,
});
const account = buildCatalog(
  [
    local(1, "Muito jogado", {
      owned: true,
      tags: [19, 21],
      addedAt: 10,
      steamApi: steamApi(6000, 30),
      achievements: { unlocked: 10, total: 10 },
    }),
    local(2, "Nunca aberto", {
      owned: true,
      tags: [122],
      addedAt: 20,
      steamApi: steamApi(0),
      steamLocal: null,
    }),
    local(3, "Tempo escondido", { owned: true, steamApi: steamApi(null), steamLocal: null }),
    local(4, "Só no computador", { owned: false, achievements: { unlocked: 1, total: 4 } }),
    local(5, "Programa", { owned: true, program: true, steamApi: steamApi(9000) }),
    local(6, "Sem conquistas", { owned: true, achievements: { unlocked: 0, total: 0 } }),
  ],
  [],
);
const pick = (view: Partial<View>) =>
  selectGames(account, { ...INITIAL_VIEW, order: "nome", ...view })
    .map((game) => game.appId)
    .sort();

it("usa o maior tempo entre a conta e o computador, sem somar", () => {
  expect(account[0]).toMatchObject({ steamSeconds: 360_000, lastPlayedAt: 500 });
});

it("só chama de nunca jogado quando a Steam informa zero", () => {
  expect(account.filter(isNeverPlayed).map((game) => game.appId)).toEqual([2]);
  expect(pick({ status: ["nunca"] })).toEqual([2]);
  expect(pick({ status: ["jogados"] })).toEqual([1, 4, 6]);
  // Tempo desconhecido não entra na faixa de menos horas.
  expect(pick({ hours: ["ate10"] })).toEqual([2, 4, 6]);
  expect(pick({ hours: ["mais100"] })).toEqual([1]);
  expect(pick({ hours: ["ate10", "mais100"] })).toEqual([1, 2, 4, 6]);
});

it("filtra por conquistas, gênero e origem, e deixa programas à parte", () => {
  expect(pick({ progress: ["completas"] })).toEqual([1]);
  expect(pick({ progress: ["comecadas"] })).toEqual([4]);
  expect(pick({ progress: ["zeradas"] })).toEqual([]);
  expect(pick({ progress: ["sem"] })).toEqual([6]);
  // Na mesma categoria basta um; entre categorias, todas valem. A busca continua junto.
  expect(pick({ genre: ["19"] })).toEqual([1]);
  expect(pick({ genre: ["19", "122"] })).toEqual([1, 2]);
  expect(pick({ genre: ["19", "122"], status: ["nunca"] })).toEqual([2]);
  expect(pick({ genre: ["19", "122"], search: "muito" })).toEqual([1]);
  expect(pick({ genre: ["19"], status: ["nunca"] })).toEqual([]);
  expect(
    selectGames(account, { ...INITIAL_VIEW, order: "adicionados" }).map((game) => game.appId),
  ).toEqual([2, 1, 6, 4, 3]);
  expect(pick({ origin: ["conta"] })).toEqual([1, 2, 3, 6]);
  expect(pick({ origin: ["fora"] })).toEqual([4]);
  expect(pick({ origin: ["programas"] })).toEqual([5]);
  expect(pick({ origin: ["fora", "programas"] })).toEqual([4, 5]);
  expect(pick({ search: "programa" })).toEqual([5]);
  expect(summarizeLibrary(account)).toMatchObject({
    games: 5,
    owned: 4,
    never: 1,
    unlocked: 11,
    complete: 1,
    gamesWithProgress: 2,
  });
});

it("guarda os filtros no endereço, entende links antigos e ignora valores inválidos", () => {
  const view: View = {
    ...INITIAL_VIEW,
    search: "a b",
    genre: ["19", "122"],
    hours: ["ate10"],
    order: "horas",
  };
  expect(readView(new URLSearchParams(writeView(view)))).toEqual(view);
  expect(writeView(view)).toContain("genero=19,122");
  expect(writeView(INITIAL_VIEW)).toBe("");
  expect(readView(new URLSearchParams("filtro=nunca&horas=mais50"))).toEqual({
    ...INITIAL_VIEW,
    status: ["nunca"],
    hours: ["ate100", "mais100"],
  });
  expect(readView(new URLSearchParams("filtro=familia&ordem=nome"))).toEqual({
    ...INITIAL_VIEW,
    origin: ["familia"],
    order: "nome",
  });
  expect(readView(new URLSearchParams("filtro=toString&genero=7&horas=x"))).toEqual(INITIAL_VIEW);
});

it("junta as conquistas do jogo com as da pessoa sem inventar o que falta", () => {
  const list: [string, string, string | null, null, null, 0 | 1, number][] = [
    ["rara", "Rara", null, null, null, 1, 1],
    ["comum", "Comum", "x", null, null, 0, 90],
    ["feita", "Feita", "x", null, null, 1, 5],
    ["sem-data", "Sem data", "x", null, null, 0, 50],
  ];
  const base = { list, playerCheckedAt: null, stats: null, problem: null };
  const mine = mergeAchievements(1, {
    ...base,
    player: {
      total: 4,
      unlocked: [
        ["feita", 100],
        ["sem-data", null],
      ],
    },
  });
  expect(mine.map((item) => item.id)).toEqual(["feita", "sem-data", "comum", "rara"]);
  expect(mine[0]).toMatchObject({ unlocked: true, unlockedAt: 100, secret: false });
  expect(mine[1]).toMatchObject({ unlocked: true, unlockedAt: null });
  expect(mine[3]).toMatchObject({ unlocked: false, secret: true });
  // Sem a resposta da pessoa, ninguém é pendente: é desconhecido.
  expect(mergeAchievements(1, { ...base, player: null })[0]).toMatchObject({ unlocked: null });
});

it("junta a família pelo número do jogo, sem duplicar nem somar", () => {
  const member = (steamId: string, me: boolean) => ({
    steamId,
    me,
    name: me ? "Ana" : "Bia",
    avatarUrl: null,
    joinedAt: null,
  });
  const item = (appId: number, owners: string[], change = {}) => ({
    appId,
    name: `Família ${appId}`,
    imageUrl: null,
    capsuleUrl: null,
    tags: [],
    kind: 0,
    modes: [],
    owners,
    excluded: 0,
    minutes: 0,
    lastPlayedAt: null,
    favorite: false,
    status: null,
    removed: false,
    ...change,
  });
  const shared = readGames({
    family: { name: "Pragas", observedAt: 1, members: [member("1", true), member("2", false)] },
    games: [
      item(1, ["1", "2"], { minutes: 90 }),
      item(2, ["2"]),
      item(3, ["2"], { removed: true }),
      item(4, ["2"], { excluded: 1 }),
      item(5, ["saiu"]),
    ],
  });
  const merged = buildCatalog([local(1, "Meu", { owned: true, favorite: true })], [], shared);
  expect(merged.map((game) => [game.appId, game.hidden])).toEqual([
    [1, false],
    [2, false],
    [3, true],
    [4, true],
  ]);
  expect(merged[0]).toMatchObject({ name: "Meu", favorite: true, steamSeconds: 5400, owned: true });
  expect(merged[0]?.shared?.owners.map((owner) => owner.name)).toEqual(["Ana", "Bia"]);
  // Zero informado pela Steam: nunca jogado. Não conta como jogo da própria conta.
  expect(isNeverPlayed(merged[1]!)).toBe(true);
  expect(summarizeLibrary(merged.filter((game) => !game.hidden))).toMatchObject({
    owned: 1,
    borrowable: 1,
    outside: 0,
    never: 0,
  });
  const only = selectGames(merged, { ...INITIAL_VIEW, origin: ["familia"] });
  expect(only.map((game) => game.appId)).toContain(2);
  expect(only.map((game) => game.appId)).not.toContain(1);

  const ids = (view: Partial<View>) =>
    selectGames(merged, { ...INITIAL_VIEW, order: "nome", ...view }).map(({ appId }) => appId);
  // O não compartilhado só aparece no filtro dele; o retirado pela pessoa, em nenhum.
  expect(ids({})).toEqual([2, 1]);
  expect(ids({ search: "4" })).toEqual([]);
  expect(ids({ family: ["bloqueados"] })).toEqual([4]);
  expect(ids({ family: ["compartilhados"] })).toEqual([2, 1]);
  expect(ids({ family: ["repetidos"] })).toEqual([1]);
  expect(ids({ owner: "1" })).toEqual([1]);
  expect(ids({ owner: "2" })).toEqual([2, 1]);
  expect(ids({ owner: "2", family: ["bloqueados"] })).toEqual([4]);
  expect(ids({ order: "copias" })).toEqual([1, 2]);
});

it("leva os links antigos da lista da família para a Biblioteca", () => {
  const moved = (query: string) => fromFamilyLink(new URLSearchParams(query));
  expect(moved("")).toBeNull();
  expect(moved("utm=x")).toBeNull();
  expect(moved("dono=2")).toBe("/biblioteca?dono=2&familia=compartilhados&ordem=nome");
  expect(moved("mostrar=emprestados&busca=a")).toBe(
    "/biblioteca?busca=a&origem=familia&ordem=nome",
  );
  expect(moved("mostrar=jogados&ordem=copias")).toBe(
    "/biblioteca?estado=jogados&familia=compartilhados&ordem=copias",
  );
  expect(moved("mostrar=toString")).toBeNull();
});
