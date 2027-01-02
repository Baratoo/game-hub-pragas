import { finishLogin, isAdmin, logout, renewLogin, requireUser, startLogin } from "./auth";
import { approvePairing, finishPairing, syncSessions } from "./collector";
import * as db from "./db/queries";
import { getFamily, getFamilyGroup } from "./family";
import { getDiscover, getShowcase, updateGame } from "./games";
import { HttpError, json, now, requireSameOrigin } from "./http";
import { getLocal, syncLocal } from "./local";
import {
  completeGames,
  getGameAchievements,
  getGamePage,
  requestProgress,
  requestSync,
  syncPeriodically,
} from "./library";
import { getNews, readMoreNews } from "./news";
import { handlePeople } from "./people";
import { reportError } from "./reports";
import { findGames, getShopGame, getShopList, searchShop } from "./shop";
import {
  addWish,
  getWishes,
  importWishes,
  refreshPrices,
  refreshWishes,
  removeWishes,
  saveWishSettings,
  seeWishAlerts,
} from "./user-wishes";
import { getWishlist, readMoreWishes } from "./wishlist";

/** Cada página é um pedido: com poucas sessões por vez, o histórico demorava a chegar inteiro. */
const PAGE_SIZE = 500;
/** Intervalo da tarefa periódica, como em wrangler.jsonc. */
const PASS = 10 * 60 * 1000;

function parseCursor(value: string | null) {
  if (value === null) return null;
  const match = /^(\d{1,12})-(\d{1,15})$/.exec(value);
  if (!match) throw new HttpError(400, "invalid_cursor");
  return { startedAt: Number(match[1]), id: Number(match[2]) };
}

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const key = `${request.method} ${url.pathname}`;

  switch (key) {
    case "GET /api/health":
      return json({ ok: true });
    case "GET /api/auth/steam":
      return startLogin(url, env);
    case "GET /api/auth/steam/callback":
      return finishLogin(request, url, env);
    case "POST /api/pairing/token":
      return finishPairing(request, env);
    case "POST /api/sync/sessions": {
      const response = await syncSessions(request, env);
      ctx.waitUntil(completeGames(env));
      return response;
    }
    case "POST /api/sync/local": {
      const response = await syncLocal(request, env, ctx);
      ctx.waitUntil(completeGames(env));
      return response;
    }
  }

  // Daqui em diante, tudo exige a pessoa autenticada no site.
  if (request.method !== "GET") requireSameOrigin(request);
  if (key === "POST /api/auth/logout") return logout(request, env);
  const user = await requireUser(request, env);

  if (key === "GET /api/me") {
    const [summary, devices, renewed] = await Promise.all([
      db.summarize(env.DB, user.id),
      db.listDevices(env.DB, user.id),
      renewLogin(request, env, user),
    ]);
    const admin = isAdmin(env, user.steamId);
    return json(
      { name: user.name, steamId: user.steamId, admin, summary, devices },
      { headers: renewed ? { "Set-Cookie": renewed } : undefined },
    );
  }
  if (key === "GET /api/sessions") {
    const before = parseCursor(url.searchParams.get("before"));
    const rows = await db.listSessions(env.DB, user.id, before, PAGE_SIZE + 1);
    const items = rows.slice(0, PAGE_SIZE);
    const last = items.at(-1);
    return json({
      items: items.map((item) => ({ ...item, endApprox: item.endApprox === 1 })),
      next: rows.length > PAGE_SIZE && last ? `${last.startedAt}-${last.id}` : null,
    });
  }
  if (key === "GET /api/local") return getLocal(env, user);
  if (key === "GET /api/family") return getFamily(env, user, ctx);
  if (key === "GET /api/family/group") return getFamilyGroup(env, user);
  if (key === "GET /api/family/wishlist") return getWishlist(env, user);
  if (key === "POST /api/family/wishlist") return readMoreWishes(env, user);
  if (key === "GET /api/wishlist") return getWishes(env, user);
  if (key === "POST /api/wishlist/refresh") return refreshPrices(env, user);
  if (key === "POST /api/wishlist/import") return importWishes(env, user);
  if (key === "POST /api/wishlist/remove") return removeWishes(request, env, user);
  if (key === "PUT /api/wishlist/settings") return saveWishSettings(request, env, user);
  if (key === "POST /api/wishlist/alerts") return seeWishAlerts(request, env, user);
  const wish = /^PUT \/api\/wishlist\/([1-9]\d{0,9})$/.exec(key);
  if (wish) return addWish(env, user, Number(wish[1]));
  if (key === "GET /api/news") return getNews(env, user);
  if (key === "POST /api/news") return readMoreNews(env, user);
  if (key === "GET /api/discover") return getDiscover(env, user);
  if (key === "POST /api/errors") return reportError(request);
  if (key === "POST /api/library/sync") return requestSync(env, user);
  if (key === "POST /api/library/achievements") return requestProgress(env, user);
  const page = /^GET \/api\/games\/([1-9]\d{0,9})(\/achievements)?$/.exec(key);
  if (page) return (page[2] ? getGameAchievements : getGamePage)(env, user, Number(page[1]));
  const store = /^GET \/api\/store\/([1-9]\d{0,9})$/.exec(key);
  if (store) return getShowcase(env, Number(store[1]));
  if (key === "GET /api/shop/search") return searchShop(env, url.searchParams);
  if (key === "GET /api/shop/find") return findGames(env, url.searchParams);
  const sold = /^GET \/api\/shop\/game\/([1-9]\d{0,9})$/.exec(key);
  if (sold) return getShopGame(env, Number(sold[1]));
  const shop = /^GET \/api\/shop\/([a-z]{1,10})$/.exec(key);
  if (shop?.[1]) return getShopList(env, ctx, shop[1]);
  const game = /^PUT \/api\/games\/([1-9]\d{0,9})$/.exec(key);
  if (game) return updateGame(request, env, user, Number(game[1]));
  if (key === "POST /api/pairing") return approvePairing(request, env, user);

  if (key === "GET /api/people" || key === "POST /api/people") {
    return handlePeople(request, env, user);
  }
  const person = /^DELETE \/api\/people\/(\d{17})$/.exec(key);
  if (person) return handlePeople(request, env, user, person[1]);

  const device = /^DELETE \/api\/devices\/(\d{1,15})$/.exec(key);
  if (device) {
    const deleted = await db.deleteDevice(env.DB, user.id, Number(device[1]));
    if (!deleted) throw new HttpError(404, "not_found");
    return new Response(null, { status: 204 });
  }
  throw new HttpError(404, "not_found");
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    try {
      return await route(request, env, ctx);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.code }, { status: error.status });
      console.error(error);
      return json({ error: "internal" }, { status: 500 });
    }
  },
  async scheduled(event, env) {
    await db.deleteExpired(env.DB, now());
    // Uma passagem sim, outra não, é dos preços desejados: listas longas não atrasam a biblioteca.
    const turn = Math.floor(event.scheduledTime / PASS) % 2 === 1;
    if (turn && (await refreshWishes(env))) return;
    await syncPeriodically(env);
  },
} satisfies ExportedHandler<Env>;
