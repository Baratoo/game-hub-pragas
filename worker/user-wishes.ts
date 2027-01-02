import type { User } from "./db/queries";
import * as db from "./db/user-wishes";
import { saveWishlistGames } from "./db/wishlist";
import { HttpError, json, now, readJson, strictObject } from "./http";
import { fetchShopGames } from "./steam";
import { fetchWishes, MAX_WISHES } from "./steam-web";

// Lista de desejos da própria pessoa. A Steam só deixa ler a lista de lá, e só quando ela é pública;
// não há caminho oficial para pôr ou tirar jogos (RESEARCH.md). Por isso a lista vive aqui, e a da
// Steam só é copiada quando a pessoa pede.

const HOUR = 60 * 60;
/** Com a página aberta, o preço é mais novo que na leitura de fundo. */
const PAGE_AGE = 3 * HOUR;
const BACKGROUND_AGE = 6 * HOUR;
const GAMES_PER_STEP = 25;

const warn = (error: unknown) =>
  console.warn("Loja da Steam indisponível", error instanceof Error ? error.message : "");

async function readPrices(env: Env, appIds: number[]) {
  const found = await fetchShopGames(env.STEAM_STORE_URL, appIds);
  await db.deleteOldAlerts(env.DB, now());
  await saveWishlistGames(env.DB, appIds, found, now());
  return found;
}

const text = (body: string) =>
  new Response(body, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export async function getWishes(env: Env, user: User) {
  const [{ items, alerts }, settings, pending] = await Promise.all([
    db.readWishes(env.DB, user),
    db.readSettings(env.DB, user.id),
    db.countStale(env.DB, user.id, now() - PAGE_AGE),
  ]);
  return text(
    `{"items":${items},"alerts":${alerts},"settings":${JSON.stringify(settings)},"pending":${pending}}`,
  );
}

/** Põe um jogo na lista e devolve como ele ficou. Repetir não duplica. */
export async function addWish(env: Env, user: User, appId: number) {
  const { wished, owned, total } = await db.stateOf(env.DB, user.id, appId);
  if (!wished) {
    if (owned) throw new HttpError(409, "owned");
    if (total >= MAX_WISHES) throw new HttpError(409, "list_full");
    const time = now();
    const known = await db.readStoreCheck(env.DB, appId);
    let name = known?.name ?? undefined;
    if (!known?.listed || known.checkedAt <= time - PAGE_AGE) {
      // Sem a Steam, o jogo entra assim mesmo e o preço vem depois.
      const found = await readPrices(env, [appId]).catch(warn);
      if (found && !found.has(appId)) throw new HttpError(404, "not_found");
      name = found?.get(appId)?.name ?? name;
    }
    await db.addWishes(env.DB, user.id, [{ appId, addedAt: time, name }], MAX_WISHES);
  }
  const { items } = await db.readWishes(env.DB, user, appId);
  if (items === "[]") throw new HttpError(409, "not_saved");
  return text(items.slice(1, -1));
}

export async function removeWishes(request: Request, env: Env, user: User) {
  const { appIds } = strictObject(await readJson(request, 10_000), ["appIds"]);
  if (
    !Array.isArray(appIds) ||
    appIds.length === 0 ||
    appIds.length > MAX_WISHES ||
    !appIds.every((id) => Number.isInteger(id) && id > 0)
  ) {
    throw new HttpError(400, "invalid_fields");
  }
  await db.removeWishes(env.DB, user.id, appIds as number[]);
  return new Response(null, { status: 204 });
}

export async function saveWishSettings(request: Request, env: Env, user: User) {
  const body = strictObject(await readJson(request, 200), ["keepOwned", "shareFamily"]);
  if (typeof body.keepOwned !== "boolean" || typeof body.shareFamily !== "boolean") {
    throw new HttpError(400, "invalid_fields");
  }
  await db.saveSettings(env.DB, user.id, body as db.WishSettings);
  await db.dropOwned(env.DB, user.id);
  return new Response(null, { status: 204 });
}

/** Marca como vistos os avisos até a data, de um jogo ou, com "appId" nulo, de todos. */
export async function seeWishAlerts(request: Request, env: Env, user: User) {
  const { until, appId } = strictObject(await readJson(request, 100), ["until", "appId"]);
  if (!Number.isInteger(until) || !(appId === null || Number.isInteger(appId))) {
    throw new HttpError(400, "invalid_fields");
  }
  await db.seeAlerts(env.DB, user.id, Number(until), appId as number | null);
  return new Response(null, { status: 204 });
}

/** Copia para cá o que falta da lista pública da Steam. Nunca tira nada nem escreve na Steam. */
export async function importWishes(env: Env, user: User) {
  const time = now();
  const wishes = await fetchWishes(env, user.steamId).catch(() => {
    throw new HttpError(502, "steam_unavailable");
  });
  const added =
    wishes.length > 0
      ? await db.addWishes(
          env.DB,
          user.id,
          wishes.map(({ appId, addedAt }) => ({ appId, addedAt: addedAt ?? time })),
          MAX_WISHES,
        )
      : 0;
  return json({ found: wishes.length, added });
}

/** Lê o preço de alguns jogos atrasados. Devolve quantos faltam. */
export async function refreshPrices(env: Env, user: User) {
  const before = now() - PAGE_AGE;
  await db.dropOwned(env.DB, user.id);
  const ids = await db.listStale(env.DB, user.id, before, GAMES_PER_STEP);
  if (ids.length > 0) {
    await readPrices(env, ids).catch((error: unknown) => {
      warn(error);
      throw new HttpError(502, "steam_unavailable");
    });
  }
  return json({ pending: await db.countStale(env.DB, user.id, before) });
}

/** Parte da tarefa periódica: preços dos jogos desejados por alguém. Devolve se havia o que fazer. */
export async function refreshWishes(env: Env) {
  await db.dropOwned(env.DB, null);
  const ids = await db.listStale(env.DB, null, now() - BACKGROUND_AGE, GAMES_PER_STEP);
  if (ids.length === 0) return false;
  try {
    await readPrices(env, ids);
    return true;
  } catch (error) {
    warn(error);
    return false;
  }
}
