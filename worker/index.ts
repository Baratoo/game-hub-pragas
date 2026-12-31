import { finishLogin, logout, requireUser, startLogin } from "./auth";
import { approvePairing, finishPairing, syncSessions } from "./collector";
import * as db from "./db/queries";
import { HttpError, json, now, requireSameOrigin } from "./http";
import { getLocal, syncLocal } from "./local";
import { fetchGame } from "./steam";

const PAGE_SIZE = 50;
const DAY = 24 * 60 * 60;

/** Completa nome e capa. Poucos por vez, para caber no limite do plano gratuito. */
async function completeGames(env: Env, limit: number) {
  const time = now();
  const pending = await db.gamesToCheck(env.DB, time - 7 * DAY, limit);
  await Promise.all(
    pending.map(async (appId) => {
      try {
        await db.saveGame(env.DB, appId, await fetchGame(env.STEAM_STORE_URL, appId), time);
      } catch (error) {
        console.warn("Loja da Steam indisponível", error instanceof Error ? error.message : "");
      }
    }),
  );
}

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
      ctx.waitUntil(completeGames(env, 3));
      return response;
    }
    case "POST /api/sync/local": {
      const response = await syncLocal(request, env);
      ctx.waitUntil(completeGames(env, 3));
      return response;
    }
  }

  // Daqui em diante, tudo exige a pessoa autenticada no site.
  if (request.method !== "GET") requireSameOrigin(request);
  if (key === "POST /api/auth/logout") return logout(request, env);
  const user = await requireUser(request, env);

  if (key === "GET /api/me") {
    const [summary, devices] = await Promise.all([
      db.summarize(env.DB, user.id),
      db.listDevices(env.DB, user.id),
    ]);
    return json({ name: user.name, steamId: user.steamId, summary, devices });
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
  if (key === "POST /api/pairing") return approvePairing(request, env, user);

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
  async scheduled(_event, env) {
    await db.deleteExpired(env.DB, now());
    await completeGames(env, 15);
  },
} satisfies ExportedHandler<Env>;
