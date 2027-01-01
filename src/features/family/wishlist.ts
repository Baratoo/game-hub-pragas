import type { ShopGame } from "@/features/shop/data";
import { hasDeal } from "@/features/shop/taste";

import type { Member, WishlistResponse } from "./data";
import { isShared, memberName, type SharedGame } from "./family";

/** O mesmo limite de worker/steam-web.ts. */
export const MAX_WISHES = 500;
const LIMIT = 24;

export type Wish = ShopGame & { wantedBy: Member[] };
type OwnedWish = SharedGame & { wantedBy: Member[] };

const byDeal = (now: number) => (a: Wish, b: Wish) =>
  (hasDeal(b, now) ? (b.price?.percent ?? 0) : 0) - (hasDeal(a, now) ? (a.price?.percent ?? 0) : 0);

/** Cada jogo aparece uma vez só, no grupo que mais ajuda a decidir a compra. */
export function chooseWishes(
  { games }: WishlistResponse,
  members: Member[],
  family: SharedGame[],
  now: number,
) {
  const byId = new Map(members.map((member) => [member.steamId, member]));
  const shared = new Map(family.filter(isShared).map((game) => [game.appId, game]));
  const owned: OwnedWish[] = [];
  const wishes: Wish[] = [];
  for (const { game, wantedBy: ids } of games) {
    const wantedBy = ids
      .flatMap((id) => byId.get(id) ?? [])
      .sort((a, b) => Number(b.me) - Number(a.me));
    if (wantedBy.length === 0) continue;
    const copy = shared.get(game.appId);
    if (copy) owned.push({ ...copy, wantedBy });
    else wishes.push({ ...game, wantedBy });
  }
  const sorted = wishes.sort(byDeal(now));
  const alone = sorted.filter(({ wantedBy }) => wantedBy.length === 1);
  const others = alone.filter((game) => !hasDeal(game, now));
  return {
    owned: owned.slice(0, LIMIT),
    together: sorted
      .filter(({ wantedBy }) => wantedBy.length > 1)
      .sort((a, b) => b.wantedBy.length - a.wantedBy.length)
      .slice(0, LIMIT),
    deals: alone.filter((game) => hasDeal(game, now)).slice(0, LIMIT),
    others: others.slice(0, LIMIT),
    hidden: Math.max(0, others.length - LIMIT),
  };
}

const names = new Intl.ListFormat("pt-BR");

export const wantedText = (members: Member[]) =>
  `${names.format(members.map(memberName))} ${members.length === 1 ? "quer" : "querem"}`;

/** Quem quer e se uma compra serve a mais de uma pessoa. */
export function wishText(game: Wish, now: number) {
  const unreleased = game.releasedAt === null || game.releasedAt > now;
  const sharing = game.free
    ? "Cada um baixa o seu"
    : game.familySharing
      ? "Dá para compartilhar na família"
      : "A Steam não compartilha este jogo na família";
  return [wantedText(game.wantedBy), unreleased ? "Ainda não lançado" : sharing].join(". ");
}
