import { formatDate, toDate } from "@/features/history/format";
import { money } from "@/features/shop/price";
import { hasDeal } from "@/features/shop/taste";

import type { Wish, WishAlert } from "./data";

const DAY = 24 * 60 * 60;
/** Por quanto tempo uma promoção é novidade. */
const NEW_FOR = 7 * DAY;

/** "unread": a loja ainda não respondeu. "unreleased": sem preço porque ainda não saiu. */
export type Offer = "owned" | "deal" | "full" | "free" | "unreleased" | "unavailable" | "unread";

export function offerOf(wish: Wish, now: number): Offer {
  const { game, checkedAt, ownedSince } = wish;
  if (ownedSince !== null) return "owned";
  if (!game) return checkedAt === null ? "unread" : "unavailable";
  if (game.free) return "free";
  if (game.price) return hasDeal(game, now) ? "deal" : "full";
  return game.releasedAt === null || game.releasedAt > now ? "unreleased" : "unavailable";
}

/** Quanto custa agora, em centavos. Desconto vencido não vale mais. */
export function priceOf({ game }: Wish, now: number) {
  if (!game) return null;
  if (game.free) return 0;
  if (!game.price) return null;
  return hasDeal(game, now) ? game.price.now : game.price.before;
}

export const percentOf = (wish: Wish, now: number) =>
  offerOf(wish, now) === "deal" ? (wish.game?.price?.percent ?? 0) : 0;

export const isNewDeal = (wish: Wish, now: number) =>
  offerOf(wish, now) === "deal" && wish.dealSince !== null && now - wish.dealSince < NEW_FOR;

/** A oferta de agora é o menor preço que o site já viu. No primeiro dia não há com o que comparar. */
export const isLowest = (wish: Wish, now: number) =>
  percentOf(wish, now) > 0 &&
  wish.lowest !== null &&
  now - wish.lowest.since >= DAY &&
  priceOf(wish, now) === wish.lowest.price;

export const FILTERS = {
  todos: { label: "Todos", test: () => true },
  promocao: {
    label: "Em promoção",
    test: (wish: Wish, now: number) => offerOf(wish, now) === "deal",
  },
  cheio: {
    label: "Sem promoção",
    test: (wish: Wish, now: number) => offerOf(wish, now) === "full",
  },
  comprados: {
    label: "Comprados",
    test: (wish: Wish, now: number) => offerOf(wish, now) === "owned",
  },
  indisponiveis: {
    label: "Indisponíveis",
    test: (wish: Wish, now: number) => offerOf(wish, now) === "unavailable",
  },
} satisfies Record<string, { label: string; test: (wish: Wish, now: number) => boolean }>;
export type Filter = keyof typeof FILTERS;

export const ORDERS = {
  adicao: "Adicionados por último",
  promocoes: "Promoções mais recentes",
  desconto: "Maior desconto",
  menor: "Menor preço",
  maior: "Maior preço",
  nome: "Nome",
} as const;
export type Order = keyof typeof ORDERS;

export type View = { filter: Filter; order: Order };
const isKey = <T extends object>(options: T, value: string | null): value is keyof T & string =>
  value !== null && Object.hasOwn(options, value);

export function readView(params: URLSearchParams): View {
  const [filter, order] = [params.get("mostrar"), params.get("ordem")];
  return {
    filter: isKey(FILTERS, filter) ? filter : "todos",
    order: isKey(ORDERS, order) ? order : "adicao",
  };
}
export function writeView({ filter, order }: View) {
  const params = new URLSearchParams();
  if (filter !== "todos") params.set("mostrar", filter);
  if (order !== "adicao") params.set("ordem", order);
  return params.toString();
}

export const titleOf = ({ appId, name, game }: Wish) => game?.name ?? name ?? `Jogo ${appId}`;

export function selectWishes(wishes: Wish[], { filter, order }: View, now: number) {
  const byName = (a: Wish, b: Wish) => titleOf(a).localeCompare(titleOf(b), "pt-BR");
  /** Sem preço conhecido, o jogo fica sempre no fim. */
  const byPrice = (direction: 1 | -1) => (a: Wish, b: Wish) => {
    const [x, y] = [priceOf(a, now), priceOf(b, now)];
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return (x - y) * direction;
  };
  const dealAt = (wish: Wish) => (percentOf(wish, now) > 0 ? (wish.dealSince ?? 1) : 0);
  const compare: Record<Order, (a: Wish, b: Wish) => number> = {
    nome: byName,
    menor: byPrice(1),
    maior: byPrice(-1),
    desconto: (a, b) => percentOf(b, now) - percentOf(a, now),
    promocoes: (a, b) => dealAt(b) - dealAt(a),
    adicao: (a, b) => b.addedAt - a.addedAt,
  };
  return wishes
    .filter((wish) => FILTERS[filter].test(wish, now))
    .sort((a, b) => compare[order](a, b) || byName(a, b));
}

const shortDate = (seconds: number) =>
  toDate(seconds).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** A situação da oferta em uma frase. */
export function offerText(wish: Wish, now: number) {
  const endsAt = wish.game?.price?.endsAt;
  const texts: Record<Offer, string> = {
    owned: `Comprado: na sua conta Steam desde ${formatDate(wish.ownedSince ?? now)}`,
    deal: endsAt ? `Em promoção até ${shortDate(endsAt)}` : "Em promoção",
    full: "Sem promoção agora",
    free: "Gratuito na Steam",
    unreleased: "Ainda não lançado ou sem preço",
    unavailable: wish.game
      ? "Não está à venda agora"
      : "A loja não informa este item: pode ser DLC, programa, conteúdo adulto ou ter saído de lá",
    unread: "Preço ainda não verificado",
  };
  return texts[offerOf(wish, now)];
}

/** Só aparece quando ajuda a decidir: a oferta de agora é a melhor que o site já viu. */
export function lowestText(wish: Wish, now: number) {
  return wish.lowest && isLowest(wish, now)
    ? `Menor preço visto pelo site desde ${formatDate(wish.lowest.since)}`
    : null;
}

/** Quando o preço foi lido: a hora, se foi hoje. */
export function checkedText({ checkedAt }: Wish, now: number) {
  if (checkedAt === null) return null;
  const date = toDate(checkedAt);
  return date.toDateString() === toDate(now).toDateString()
    ? `hoje às ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
    : `em ${formatDate(checkedAt)}`;
}

/** O preço de antes, o de agora e o desconto. */
export const alertText = ({ fullPrice, price, percent }: WishAlert) =>
  `De ${money(fullPrice)} por ${money(price)}, ${percent}% de desconto`;

export function alertEnd({ endsAt }: WishAlert, now: number) {
  if (endsAt === null) return null;
  return endsAt <= now ? "Esta promoção já terminou" : `Vale até ${shortDate(endsAt)}`;
}
