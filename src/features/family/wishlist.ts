import type { ShopGame } from "@/features/shop/data";
import { hasDeal } from "@/features/shop/taste";

import type { Member, WishlistResponse } from "./data";
import { isShared, memberName, type SharedGame } from "./family";
import { playsTogether } from "./group";

/** O mesmo limite de worker/steam-web.ts. */
export const MAX_WISHES = 500;
const LIMIT = 60;

/** Jogo para comprar. Sem ninguém em "wantedBy", é sugestão da loja. */
export type Purchase = ShopGame & { wantedBy: Member[] };
type OwnedWish = SharedGame & { wantedBy: Member[] };

const percentOf = (game: ShopGame, now: number) =>
  hasDeal(game, now) ? (game.price?.percent ?? 0) : 0;

/** O que mais de um quer, desejos em promoção, sugestões e, por fim, desejos sem promoção. */
function order(game: Purchase, now: number) {
  if (game.wantedBy.length > 1) return 0;
  if (game.wantedBy.length === 0) return 2;
  return percentOf(game, now) > 0 ? 1 : 3;
}

/** Cada jogo aparece uma vez só. Os que a família já empresta ficam à parte. */
export function choosePurchases(
  wanted: WishlistResponse["games"],
  members: Member[],
  family: SharedGame[],
  suggestions: ShopGame[],
  now: number,
) {
  const byId = new Map(members.map((member) => [member.steamId, member]));
  const shared = new Map(family.filter(isShared).map((game) => [game.appId, game]));
  const owned: OwnedWish[] = [];
  const items = new Map<number, Purchase>();
  for (const { game, wantedBy: ids } of wanted) {
    const wantedBy = ids
      .flatMap((id) => byId.get(id) ?? [])
      .sort((a, b) => Number(b.me) - Number(a.me));
    if (wantedBy.length === 0) continue;
    const copy = shared.get(game.appId);
    if (copy) owned.push({ ...copy, wantedBy });
    else items.set(game.appId, { ...game, wantedBy });
  }
  for (const game of suggestions) {
    if (!items.has(game.appId)) items.set(game.appId, { ...game, wantedBy: [] });
  }
  const sorted = [...items.values()].sort(
    (a, b) =>
      order(a, now) - order(b, now) ||
      b.wantedBy.length - a.wantedBy.length ||
      // As sugestões já vêm na ordem do gosto da família.
      (a.wantedBy.length === 0 ? 0 : percentOf(b, now) - percentOf(a, now)),
  );
  return {
    owned,
    items: sorted.slice(0, LIMIT),
    hidden: Math.max(0, sorted.length - LIMIT),
  };
}

export const PURCHASE_FILTERS = {
  all: { label: "Tudo", test: () => true },
  many: { label: "Mais de uma pessoa quer", test: ({ wantedBy }: Purchase) => wantedBy.length > 1 },
  deals: { label: "Em promoção", test: (game: Purchase, now: number) => percentOf(game, now) > 0 },
  shared: {
    label: "Compartilham na família",
    test: (game: Purchase) => game.familySharing === true && !game.free,
  },
} satisfies Record<string, { label: string; test: (game: Purchase, now: number) => boolean }>;
export type PurchaseFilter = keyof typeof PURCHASE_FILTERS;

const names = new Intl.ListFormat("pt-BR");

export const wantedText = (members: Member[]) =>
  `${names.format(members.map(memberName))} ${members.length === 1 ? "quer" : "querem"}`;

/** Quantas cópias comprar. "players" é quantos querem jogar ao mesmo tempo. */
export function copiesToBuy(
  game: ShopGame & { wantedBy?: Member[] },
  now: number,
  players = Math.max(2, game.wantedBy?.length ?? 0),
) {
  if (game.releasedAt === null || game.releasedAt > now) return "Ainda não lançado";
  if (game.free) return "Cada um baixa o seu";
  if (!game.familySharing) return "A Steam não compartilha: uma cópia por pessoa";
  return playsTogether(game)
    ? `Juntos ao mesmo tempo: ${players} cópias`
    : "Uma cópia serve à família, um por vez";
}
