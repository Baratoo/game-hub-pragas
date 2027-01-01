import { expect, it } from "vitest";

import type { LocalGame } from "@/features/games/types";
import type { ShopGame } from "@/features/shop/data";
import {
  baseName,
  chooseGames,
  type Known,
  type Lists,
  pairOf,
  readTaste,
  reasonText,
  searchesFor,
  similarTo,
} from "@/features/shop/taste";

// Pessoas e jogos fictícios.
const NOW = 1_800_000_000;
const DAY = 86_400;
const [RPG, FANTASY, CARDS, DECK, SURVIVAL, CRAFT, RACING, CARS, SOLO] = [
  122, 1684, 1666, 32322, 1662, 1702, 699, 1644, 4182,
];
const ROLE = [RPG, FANTASY, SOLO];
const CARD = [CARDS, DECK, SOLO];
const RACE = [RACING, CARS, SOLO];

let next = 1;
const played = (
  name: string,
  tags: number[],
  hours: number,
  { recent = 0, ago = 300, ...change }: { recent?: number; ago?: number } & Partial<LocalGame> = {},
): LocalGame => ({
  appId: next++,
  name,
  imageUrl: null,
  capsuleUrl: null,
  owned: true,
  addedAt: null,
  program: false,
  tags,
  achievements: null,
  steamApi: { minutes: hours * 60, recentMinutes: recent * 60, lastPlayedAt: NOW - ago * DAY },
  steamLocal: null,
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  ...change,
});
const offer = (name: string, tags: number[], change: Partial<ShopGame> = {}): ShopGame => ({
  appId: next++,
  name,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: "https://shared.akamai.steamstatic.com/b.jpg",
  tags,
  releasedAt: NOW - 900 * DAY,
  reviews: { positive: 90, count: 5000 },
  free: false,
  price: { now: 5000, before: 5000, percent: 0, endsAt: null },
  ...change,
});
const sale = (percent: number, endsAt: number | null = NOW + DAY) => ({
  price: { now: 100 - percent, before: 100, percent, endsAt },
});
const many = (label: string, tags: number[], total = 30, change: Partial<ShopGame> = {}) =>
  Array.from({ length: total }, (_, index) => offer(`${label} ${index}`, tags, change));

const choose = (library: LocalGame[], lists: Partial<Lists>, known: Partial<Known> = {}) => {
  const all: Lists = { new: [], deals: [], top: [], found: [], ...lists };
  const taste = readTaste(library, Object.values(all).flat(), NOW);
  return chooseGames(taste, all, { library, removed: [], shared: [], ...known }, NOW);
};
const label = (names: string[]) => names.map((name) => name.split(" ")[0]);
const count = (names: string[], wanted: string) =>
  label(names).filter((name) => name === wanted).length;
const names = (picks: { game: ShopGame }[]) => picks.map(({ game }) => game.name);

const veteran = () => [
  played("Reino", ROLE, 200),
  played("Dragão", ROLE, 400),
  played("Masmorra", ROLE, 90, { ago: 120 }),
];
const catalog = () => [...many("Rpg", ROLE), ...many("Cartas", CARD), ...many("Corrida", RACE)];

it("poucos dias de um gênero novo mudam a vitrine, mas não apagam o histórico", () => {
  const before = names(choose(veteran(), { found: catalog() }).recommended);
  expect(count(before, "Rpg")).toBe(12);

  const phase = [...veteran(), played("Baralho", CARD, 8, { recent: 8, ago: 0 })];
  const after = names(choose(phase, { found: catalog() }).recommended);
  expect(count(after, "Cartas")).toBeGreaterThanOrEqual(4);
  expect(count(after, "Rpg")).toBeGreaterThanOrEqual(4);
  expect(count(after, "Corrida")).toBe(0);
});

it("quem joga muito um gênero agora vê mais dele do que do passado", () => {
  const switched = [...veteran(), played("Baralho", CARD, 60, { recent: 30, ago: 0 })];
  const result = names(choose(switched, { found: catalog() }).recommended);
  expect(count(result, "Cartas")).toBeGreaterThan(count(result, "Rpg"));
  expect(count(result, "Rpg")).toBeGreaterThan(0);
});

it("pessoas diferentes recebem banners diferentes, cada um com o motivo", () => {
  const racer = [1, 2, 3].map((n) => played(`Pista ${n}`, RACE, 50 * n));
  const lists = { found: catalog() };
  const one = choose(veteran(), lists).banners;
  const other = choose(racer, lists).banners;
  expect(count(names(one), "Rpg")).toBeGreaterThan(0);
  expect(count(names(other), "Corrida")).toBeGreaterThan(0);
  // A descoberta de um pode ser o gosto do outro: ela não entra na conta.
  const own = (list: typeof one) => names(list.filter(({ kind }) => kind !== "discovery"));
  const shared = own(one).filter((name) => own(other).includes(name));
  expect(shared).toEqual([]);
  for (const { because, kind } of one) expect(because === null).toBe(kind === "discovery");
});

it("os banners guardam lugar para lançamento e para uma descoberta", () => {
  const launch = offer("Lançamento", ROLE, { releasedAt: NOW - 5 * DAY });
  const { banners } = choose([...veteran(), played("Agora", ROLE, 20, { recent: 5, ago: 1 })], {
    found: catalog(),
    new: [launch, offer("Estreia de corrida", RACE, { releasedAt: NOW - 5 * DAY })],
  });
  expect(banners).toHaveLength(5);
  const kinds = banners.map(({ kind }) => kind);
  expect(kinds.filter((kind) => kind === "now")).toHaveLength(2);
  expect(kinds).toContain("history");
  expect(kinds).toContain("discovery");
  expect(banners.find(({ kind }) => kind === "launch")?.game.name).toBe("Lançamento");
});

it("não sugere jogo conhecido, removido, da família ou em outra edição", () => {
  const library = [
    ...veteran(),
    played("Cidade V", ROLE, 0),
    played("Largado", RACE, 80, { status: "dropped" }),
  ];
  const removed = offer("Removido", ROLE);
  const family = offer("Da família", ROLE);
  const mine = { ...offer("Reino", ROLE), appId: library[0]!.appId };
  const good = offer("Novidade", ROLE);
  const result = choose(
    library,
    { found: [mine, removed, family, offer("Cidade V™ Enhanced Edition", ROLE), good] },
    { removed: [removed.appId], shared: [{ appId: family.appId, name: "Da família" }] },
  );
  const shown = [...result.banners, ...result.recommended, ...result.deals];
  expect(names(shown)).toEqual(["Novidade"]);
});

it("jogo abandonado não define o gosto", () => {
  const library = [
    ...veteran(),
    played("Largado", RACE, 900, { recent: 20, ago: 0, status: "dropped" }),
  ];
  expect(count(names(choose(library, { found: catalog() }).recommended), "Corrida")).toBe(0);
});

it("ofertas combinam com a pessoa e ignoram desconto vencido", () => {
  const { deals } = choose(veteran(), {
    found: many("Rpg", ROLE, 30),
    deals: [
      ...many("Barato", ROLE, 3, sale(80)),
      offer("Vencido", ROLE, sale(90, NOW - 60)),
      offer("Sem data", ROLE, sale(30, null)),
      offer("Corrida", RACE, sale(95)),
    ],
  });
  // Um dos baratos pode ter virado banner; os maiores descontos vêm antes.
  expect(label(names(deals))[0]).toBe("Barato");
  expect(names(deals)).toContain("Sem data");
  expect(names(deals)).not.toContain("Vencido");
  expect(names(deals)).not.toContain("Corrida");
});

it("descobertas ficam fora do costume, são bem avaliadas e não repetem gênero em seguida", () => {
  const { discoveries } = choose(veteran(), {
    found: [
      ...many("Rpg", ROLE),
      ...many("Corrida", [RACING, CARS], 4),
      ...many("Sobrevivência", [SURVIVAL, CRAFT], 4),
      offer("Mediano", [RACING], { reviews: { positive: 78, count: 9000 } }),
      offer("Picante", [12095, RACING]),
    ],
  });
  const kinds = label(discoveries.map(({ name }) => name));
  expect(new Set(kinds)).toEqual(new Set(["Corrida", "Sobrevivência"]));
  expect(kinds[0]).not.toBe(kinds[1]);
});

it("com poucos dados, só há destaques gerais, sem fingir que são pessoais", () => {
  const lists = { new: many("Rpg", ROLE, 3), top: many("Corrida", RACE, 6) };
  for (const library of [
    [],
    [played("Um", ROLE, 30)],
    [1, 2, 3, 4].map(() => played("Teste", ROLE, 0.2)),
  ]) {
    const result = choose(library, lists);
    expect(result.recommended).toEqual([]);
    expect(result.deals).toEqual([]);
    expect(result.discoveries).toEqual([]);
    expect(result.banners).toHaveLength(5);
    expect(result.banners.every(({ kind, because }) => kind === "global" && !because)).toBe(true);
  }
});

it("procura na loja um par de gêneros do momento e outro do histórico", () => {
  const library = [...veteran(), played("Baralho", CARD, 8, { recent: 8, ago: 0 })];
  const taste = readTaste(library, catalog(), NOW)!;
  expect(searchesFor(taste)).toEqual([
    [CARDS, DECK],
    [RPG, FANTASY],
  ]);
  // Quem não jogou nada há pouco tem só o histórico.
  expect(readTaste(veteran(), catalog(), NOW)!.nowShare).toBe(0);
  expect(searchesFor(readTaste(veteran(), catalog(), NOW)!)).toHaveLength(1);
});

it("o motivo diz só o que os dados mostram", () => {
  const now = played("Baralho", CARD, 8, { recent: 8, ago: 0 });
  const reason = (game: LocalGame, period: "now" | "history") => reasonText({ game, period }, NOW);
  expect(reason(now, "now")).toBe("Parecido com Baralho, que você jogou nas últimas semanas");
  expect(reason(played("Reino", ROLE, 1200), "history")).toBe(
    "Parecido com Reino, em que você tem 1.200 h",
  );
  expect(reason(played("Fé", ROLE, 5, { favorite: true }), "history")).toBe(
    "Parecido com Fé, um dos seus favoritos",
  );
  expect(reason(played("Lista", ROLE, 0, { status: "want" }), "history")).toBe(
    "Parecido com Lista, que você quer jogar",
  );
});

it("reconhece o mesmo jogo em outra edição", () => {
  expect(baseName("Grand Theft Auto V™ Enhanced")).toBe(baseName("Grand Theft Auto V"));
  expect(baseName("Pokéfake: Definitive Edition")).toBe("pokefake");
  expect(baseName("DARK SOULS II")).not.toBe(baseName("DARK SOULS III"));
});

it("parecidos com um jogo: os mais próximos dele, sem o que a pessoa já conhece", () => {
  const ended = played("Zerado", [SOLO, RPG, FANTASY, CARDS], 60);
  // Os gêneros vêm antes de marcadores gerais, como "Um jogador".
  expect(pairOf(ended)).not.toContain(SOLO);
  expect(pairOf({ tags: [SOLO] })).toEqual([SOLO]);
  expect(pairOf({ tags: [] })).toEqual([]);

  const owned = offer("Já tenho", [SOLO, RPG, FANTASY, CARDS]);
  const family = offer("Na família", [SOLO, RPG, FANTASY, CARDS]);
  const removed = offer("Removido", [SOLO, RPG, FANTASY, CARDS]);
  const near = offer("Próximo", [SOLO, RPG, FANTASY, CARDS]);
  const far = offer("Distante", [RACING, CARS, SOLO]);
  const found = [
    far,
    owned,
    family,
    removed,
    offer("Zerado Enhanced Edition", ended.tags),
    offer("Mal avaliado", ended.tags, { reviews: { positive: 40, count: 5000 } }),
    near,
    near,
  ];
  const known: Known = {
    library: [played("Já tenho", RACE, 1, { appId: owned.appId })],
    removed: [removed.appId],
    shared: [{ appId: family.appId, name: family.name }],
  };
  expect(similarTo(ended, found, many("Comum", RACE), known)).toEqual([near, far]);
  expect(similarTo(ended, [], [], known)).toEqual([]);
});
