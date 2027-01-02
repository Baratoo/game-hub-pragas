import { describe, expect, it } from "vitest";

import type { Member } from "@/features/family/data";
import type { SharedGame } from "@/features/family/family";
import { choosePurchases, copiesToBuy, PURCHASE_FILTERS } from "@/features/family/wishlist";
import type { ShopGame } from "@/features/shop/data";

const NOW = 1_800_000_000;
const ana: Member = { steamId: "1", name: "Ana", avatarUrl: null, joinedAt: null, me: true };
const bia: Member = { ...ana, steamId: "2", name: "Bia", me: false };
const game = (appId: number, percent = 0, change: Partial<ShopGame> = {}): ShopGame => ({
  appId,
  name: `Jogo ${appId}`,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: null,
  tags: [],
  releasedAt: NOW - 1000,
  reviews: null,
  free: false,
  familySharing: true,
  price: { now: 50, before: 100, percent, endsAt: NOW + 1000 },
  ...change,
});
const choose = (
  games: [ShopGame, string[]][],
  family: SharedGame[] = [],
  suggestions: ShopGame[] = [],
) =>
  choosePurchases(
    games.map(([item, wantedBy]) => ({ game: item, wantedBy })),
    [ana, bia],
    family,
    suggestions,
    NOW,
  );
const ids = (games: { appId: number }[]) => games.map(({ appId }) => appId);

describe("próximas compras da família", () => {
  it("põe cada jogo uma vez só: quem mais quer, promoções, sugestões e o resto", () => {
    const owned = { appId: 5, excluded: 0, owners: [bia] } as unknown as SharedGame;
    const blocked = { appId: 4, excluded: 1, owners: [bia] } as unknown as SharedGame;
    const choice = choose(
      [
        [game(1, 20), ["1"]],
        [game(2, 70), ["2"]],
        [game(3, 90), ["2", "1"]],
        [game(4), ["1"]],
        [game(5, 50), ["1"]],
        // Quem saiu da família não conta.
        [game(6, 50), ["9"]],
      ],
      [owned, blocked],
      [game(8), game(7, 90), game(3, 90)],
    );
    expect(ids(choice.items)).toEqual([3, 2, 1, 8, 7, 4]);
    expect(ids(choice.owned)).toEqual([5]);
    const { many, deals } = PURCHASE_FILTERS;
    expect(ids(choice.items.filter((item) => many.test(item)))).toEqual([3]);
    expect(ids(choice.items.filter((item) => deals.test(item, NOW)))).toEqual([3, 2, 1, 7]);
  });

  it("diz quantas cópias comprar", () => {
    const coop = { tags: [1685] };
    expect(copiesToBuy(game(1), NOW)).toBe("Uma cópia serve à família, um por vez");
    expect(copiesToBuy(game(1, 0, coop), NOW)).toBe("Juntos ao mesmo tempo: 2 cópias");
    expect(copiesToBuy(game(1, 0, coop), NOW, 3)).toBe("Juntos ao mesmo tempo: 3 cópias");
    expect(copiesToBuy(game(1, 0, { familySharing: false }), NOW)).toContain("não compartilha");
    expect(copiesToBuy(game(1, 0, { free: true }), NOW)).toBe("Cada um baixa o seu");
    expect(copiesToBuy(game(1, 0, { releasedAt: NOW + 10 }), NOW)).toBe("Ainda não lançado");
  });

  it("desconto vencido não conta como promoção, e diz quantos ficaram de fora", () => {
    const old = game(1, 50, { price: { now: 50, before: 100, percent: 50, endsAt: NOW - 1 } });
    expect(ids(choose([[old, ["1"]], [game(2, 10), ["1"]]]).items)).toEqual([2, 1]); // prettier-ignore
    const many = Array.from({ length: 66 }, (_, i): [ShopGame, string[]] => [game(i + 1), ["1"]]);
    expect(choose(many).hidden).toBe(6);
  });
});
