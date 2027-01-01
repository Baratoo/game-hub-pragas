import { describe, expect, it } from "vitest";

import type { Member } from "@/features/family/data";
import type { SharedGame } from "@/features/family/family";
import { chooseWishes, wishText } from "@/features/family/wishlist";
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
const choose = (games: [ShopGame, string[]][], family: SharedGame[] = []) =>
  chooseWishes(
    {
      people: [],
      pending: 0,
      games: games.map(([item, wantedBy]) => ({ game: item, wantedBy })),
    },
    [ana, bia],
    family,
    NOW,
  );
const ids = (games: { appId: number }[]) => games.map(({ appId }) => appId);

describe("lista de desejos da família", () => {
  it("põe cada jogo em um grupo só, com o maior desconto primeiro", () => {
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
    );
    expect(ids(choice.together)).toEqual([3]);
    expect(ids(choice.deals)).toEqual([2, 1]);
    expect(ids(choice.owned)).toEqual([5]);
    expect(ids(choice.others)).toEqual([4]);
  });

  it("diz quem quer e se dá para compartilhar", () => {
    const text = (item: ShopGame) => wishText({ ...item, wantedBy: [ana, bia] }, NOW);
    expect(text(game(1))).toBe("Você e Bia querem. Dá para compartilhar na família");
    expect(text(game(1, 0, { familySharing: false }))).toContain("não compartilha");
    expect(text(game(1, 0, { releasedAt: NOW + 10 }))).toContain("Ainda não lançado");
  });

  it("desconto vencido não conta como promoção, e diz quantos ficaram de fora", () => {
    const old = game(1, 50, { price: { now: 50, before: 100, percent: 50, endsAt: NOW - 1 } });
    expect(ids(choose([[old, ["1"]]]).deals)).toEqual([]);
    const many = Array.from({ length: 30 }, (_, i): [ShopGame, string[]] => [game(i + 1), ["1"]]);
    expect(choose(many).hidden).toBe(6);
  });
});
