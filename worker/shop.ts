import * as db from "./db/shop";
import { HttpError, json, now } from "./http";
import {
  fetchMostPlayed,
  fetchShopGames,
  fetchTopSellers,
  queryShop,
  searchByName,
  type ShopGame,
  SORT,
} from "./steam";

// Dados públicos da aba Loja, iguais para todos. Quem escolhe o que combina com a pessoa é o
// navegador dela, com a biblioteca que ele já tem: nada pessoal passa por aqui.

const HOUR = 60 * 60;
const NEW_FOR = 90 * 24 * HOUR;
const PER_PIECE = 50;
const SEARCH_COUNT = 50;
const FOUND_COUNT = 24;

const isGood = ({ reviews }: ShopGame) =>
  reviews !== null && reviews.positive >= 75 && reviews.count >= 200;

/**
 * Jogos descontraídos para jogar em grupo: engraçado com cooperativo ou multijogador pela internet, e
 * jogos de festa. Números dos marcadores da loja.
 */
const SILLY = [
  [4136, 3843],
  [4136, 3859],
  [7178, 3859],
];

type Piece = { kind: string; load: (env: Env) => Promise<ShopGame[]> };
const pieces = (
  name: string,
  total: number,
  load: (env: Env, start: number) => Promise<ShopGame[]>,
) =>
  Array.from({ length: total }, (_, index): Piece => ({
    kind: `shop_${name}_${index}`,
    load: (env) => load(env, index * PER_PIECE),
  }));

/** Cada lista é lida em pedaços, um por vez: o plano gratuito dá 10 ms por pedido. */
const LISTS: Record<string, Piece[]> = {
  new: pieces("new", 4, async (env, start) => {
    const games = await queryShop(env.STEAM_QUERY_URL, {
      sort: SORT.trending,
      start,
      count: PER_PIECE,
    });
    const oldest = now() - NEW_FOR;
    return games.filter(({ releasedAt }) => releasedAt !== null && releasedAt >= oldest);
  }),
  deals: pieces("deals", 2, async (env, start) => {
    const games = await queryShop(env.STEAM_QUERY_URL, {
      sort: SORT.wanted,
      start,
      count: PER_PIECE,
      minDiscount: 20,
    });
    return games.filter((game) => isGood(game) && (game.price?.percent ?? 0) > 0);
  }),
  top: pieces("top", 1, (env) => fetchTopSellers(env.STEAM_TOP_URL, 30)),
  played: pieces("played", 1, (env) => fetchMostPlayed(env.STEAM_PLAYED_URL, 30)),
  silly: SILLY.map((tags, index) => ({
    kind: `shop_silly_${index}`,
    load: async (env) =>
      (await queryShop(env.STEAM_QUERY_URL, { sort: SORT.wanted, count: PER_PIECE, tags })).filter(
        isGood,
      ),
  })),
};

async function refresh(env: Env, { kind, load }: Piece) {
  await db.saveShopPiece(env.DB, kind, JSON.stringify(await load(env)), now());
}

const warn = (error: unknown) =>
  console.warn("Loja da Steam indisponível", error instanceof Error ? error.message : "");

/** O pedaço que mais precisa ser lido de novo: primeiro o que falta, depois o mais velho. */
function mostDue(list: Piece[], ages: Map<string, number>) {
  const at = (piece: Piece) => ages.get(piece.kind) ?? 0;
  const [oldest] = [...list].sort((a, b) => at(a) - at(b));
  return oldest && at(oldest) < now() - HOUR ? oldest : null;
}

/** Uma passagem da tarefa periódica renova um pedaço. */
export async function refreshShop(env: Env) {
  const due = mostDue(Object.values(LISTS).flat(), await db.readShopAges(env.DB));
  if (due) await refresh(env, due).catch(warn);
}

/** Lista guardada. Se estiver velha, responde assim mesmo e renova um pedaço em seguida. */
export async function getShopList(env: Env, ctx: ExecutionContext, name: string) {
  const list = LISTS[name];
  if (!list) throw new HttpError(404, "not_found");
  const kinds = list.map(({ kind }) => kind);
  let saved = await db.readShopPieces(env.DB, kinds);
  if (saved.length === 0 && list[0]) {
    try {
      await refresh(env, list[0]);
    } catch (error) {
      warn(error);
      throw new HttpError(502, "steam_unavailable");
    }
    saved = await db.readShopPieces(env.DB, kinds);
  } else {
    const due = mostDue(list, new Map(saved.map(({ kind, checkedAt }) => [kind, checkedAt])));
    if (due) ctx.waitUntil(refresh(env, due).catch(warn));
  }
  // Junta os textos sem abrir o JSON: são até 200 jogos, e o processamento é curto.
  const games = saved.map(({ items }) => items.slice(1, -1)).filter(Boolean);
  const checkedAt = Math.min(...saved.map((piece) => piece.checkedAt));
  return new Response(`{"games":[${games.join(",")}],"checkedAt":${checkedAt}}`, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

/** Jogos bem avaliados com todos os marcadores pedidos, os mais procurados primeiro. */
export async function searchShop(env: Env, params: URLSearchParams) {
  const tags = params.get("tags") ?? "";
  if (!/^[1-9]\d{0,6}(,[1-9]\d{0,6}){0,2}$/.test(tags)) throw new HttpError(400, "invalid_tags");
  try {
    const games = await queryShop(env.STEAM_QUERY_URL, {
      sort: SORT.wanted,
      count: SEARCH_COUNT,
      tags: tags.split(",").map(Number),
      ...(params.has("deals") && { minDiscount: 20 }),
    });
    return json({ games: games.filter(isGood), checkedAt: now() });
  } catch (error) {
    warn(error);
    throw new HttpError(502, "steam_unavailable");
  }
}

/** Pesquisa da Loja pelo nome. Só o texto digitado vai para a Steam. */
export async function findGames(env: Env, params: URLSearchParams) {
  const name = (params.get("q") ?? "").trim();
  if (name.length < 2 || name.length > 60) throw new HttpError(400, "invalid_search");
  try {
    const url = `${env.STEAM_API_URL}IStoreQueryService/SearchSuggestions/v1/`;
    return json({ games: await searchByName(url, name, FOUND_COUNT), checkedAt: now() });
  } catch (error) {
    warn(error);
    throw new HttpError(502, "steam_unavailable");
  }
}

/** Um jogo da loja, para a página de quem ainda não o tem. */
export async function getShopGame(env: Env, appId: number) {
  const found = await fetchShopGames(env.STEAM_STORE_URL, [appId]).catch((error: unknown) => {
    warn(error);
    throw new HttpError(502, "steam_unavailable");
  });
  const game = found.get(appId);
  if (!game) throw new HttpError(404, "not_found");
  return json(game);
}
