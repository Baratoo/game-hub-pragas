import { describe, expect, it } from "vitest";

import type { ShopGame } from "@/features/shop/data";
import type { Wish } from "@/features/wishes/data";
import {
  alertEnd,
  alertText,
  isLowest,
  isNewDeal,
  lowestText,
  offerOf,
  readView,
  selectWishes,
  writeView,
} from "@/features/wishes/wishes";

const NOW = 1_800_000_000;
const DAY = 86_400;
const shop = (
  appId: number,
  price: ShopGame["price"],
  change: Partial<ShopGame> = {},
): ShopGame => ({
  appId,
  name: `Jogo ${appId}`,
  imageUrl: "",
  bannerUrl: null,
  tags: [],
  releasedAt: NOW - DAY,
  reviews: null,
  free: false,
  price,
  ...change,
});
const cost = (now: number, percent = 0, endsAt: number | null = null) => ({
  now,
  before: percent ? 10_000 : now,
  percent,
  endsAt,
});
const wish = (appId: number, game: ShopGame | null, change: Partial<Wish> = {}): Wish => ({
  appId,
  name: null,
  imageUrl: null,
  addedAt: NOW - appId * DAY,
  checkedAt: NOW,
  game,
  lowest: null,
  dealSince: null,
  ownedSince: null,
  shared: false,
  ...change,
});

const full = wish(1, shop(1, cost(5_000)));
const deal = wish(2, shop(2, cost(3_000, 70, NOW + DAY)), { dealSince: NOW - DAY });
const old = wish(3, shop(3, cost(8_000, 20)), { dealSince: NOW - 20 * DAY });
const ended = wish(4, shop(4, cost(4_000, 60, NOW - 1)));
const owned = wish(5, shop(5, cost(1_000, 90)), { ownedSince: NOW - 5 });
const gone = wish(6, null);
const unread = wish(7, null, { checkedAt: null });
const soon = wish(8, shop(8, null, { releasedAt: null }));
const free = wish(9, shop(9, null, { free: true }));
const all = [full, deal, old, ended, owned, gone, unread, soon, free];
const ids = (wishes: Wish[]) => wishes.map(({ appId }) => appId);

describe("situação da oferta", () => {
  it("separa promoção, preço cheio, comprado, fora da loja e ainda não lido", () => {
    expect(all.map((item) => offerOf(item, NOW))).toEqual([
      "full",
      "deal",
      "deal",
      "full", // A promoção venceu: o preço guardado não vale mais.
      "owned",
      "unavailable",
      "unread",
      "unreleased",
      "free",
    ]);
  });

  it("promoção é nova por uma semana, e só quando se sabe o começo", () => {
    expect(ids(all.filter((item) => isNewDeal(item, NOW)))).toEqual([2]);
  });

  it("não chama de menor preço um preço cheio que nunca mudou", () => {
    const lowest = { price: 5_000, at: NOW - DAY, since: NOW - DAY };
    expect(isLowest({ ...full, lowest }, NOW)).toBe(false);
    expect(isLowest({ ...deal, lowest: { ...lowest, price: 3_000 } }, NOW)).toBe(true);
    expect(lowestText({ ...deal, lowest: { ...lowest, price: 3_000 } }, NOW)).toMatch(/^Menor/);
    expect(lowestText({ ...deal, lowest: { ...lowest, price: 2_000 } }, NOW)).toBeNull();
    expect(lowestText(full, NOW)).toBeNull();
  });

  it("no primeiro dia, não chama o preço de menor", () => {
    const lowest = { price: 3_000, at: NOW - 60, since: NOW - 60 };
    expect(isLowest({ ...deal, lowest }, NOW)).toBe(false);
    expect(lowestText({ ...deal, lowest }, NOW)).toBeNull();
  });
});

describe("filtros e ordem", () => {
  const show = (filter: string, order = "adicao") =>
    ids(selectWishes(all, readView(new URLSearchParams({ mostrar: filter, ordem: order })), NOW));
  it("filtra cada situação", () => {
    expect(show("promocao")).toEqual([2, 3]);
    expect(show("cheio")).toEqual([1, 4]);
    expect(show("comprados")).toEqual([5]);
    expect(show("indisponiveis")).toEqual([6]);
    expect(show("todos")).toHaveLength(all.length);
  });
  it("ordena, com quem não tem preço no fim", () => {
    expect(show("todos", "menor").slice(0, 3)).toEqual([9, 5, 2]);
    expect(show("todos", "menor").slice(-3).sort()).toEqual([6, 7, 8]);
    expect(show("todos", "maior").slice(0, 2)).toEqual([4, 3]);
    expect(show("todos", "maior").slice(-3).sort()).toEqual([6, 7, 8]);
    expect(show("promocao", "desconto")).toEqual([2, 3]);
    expect(show("todos", "promocoes").slice(0, 2)).toEqual([2, 3]);
    expect(show("cheio", "nome")).toEqual([1, 4]);
  });
  it("guarda a escolha no endereço e ignora valor desconhecido", () => {
    expect(writeView({ filter: "promocao", order: "nome" })).toBe("mostrar=promocao&ordem=nome");
    expect(writeView(readView(new URLSearchParams("mostrar=x&ordem=toString")))).toBe("");
  });
});

it("o aviso traz os dois preços, o desconto e se ainda vale", () => {
  const alert = {
    appId: 1,
    name: null,
    imageUrl: null,
    at: 1,
    price: 3_000,
    fullPrice: 10_000,
    percent: 70,
    endsAt: NOW + DAY,
    seen: false,
  };
  expect(alertText(alert)).toMatch(/^De R\$\s100,00 por R\$\s30,00, 70% de desconto$/);
  expect(alertEnd(alert, NOW)).toMatch(/^Vale até/);
  expect(alertEnd({ ...alert, endsAt: NOW }, NOW)).toBe("Esta promoção já terminou");
  expect(alertEnd({ ...alert, endsAt: null }, NOW)).toBeNull();
});
