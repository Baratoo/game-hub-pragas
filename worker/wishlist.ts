import type { User } from "./db/queries";
import * as db from "./db/wishlist";
import { HttpError, json, now } from "./http";
import { fetchShopGames } from "./steam";
import { fetchWishlist } from "./steam-web";

// Lista de desejos da família. Nada roda sozinho: quem abre a página pede a leitura, um passo por
// pedido, para caber nos 10 ms do plano gratuito.

const HOUR = 60 * 60;
const LISTS_AGE = 6 * HOUR;
/** O preço muda mais que a lista. */
const GAMES_AGE = 3 * HOUR;
const RETRY = HOUR / 4;
const GAMES_PER_STEP = 25;

const countPending = (env: Env, user: User) =>
  db.countPendingWishes(env.DB, user, now() - LISTS_AGE, now() - GAMES_AGE);

export async function getWishlist(env: Env, user: User) {
  const [{ people, games }, pending] = await Promise.all([
    db.readWishlist(env.DB, user),
    countPending(env, user),
  ]);
  return new Response(`{"people":${people},"games":${games},"pending":${pending}}`, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

/** Lê as listas atrasadas ou, com elas em dia, os dados de alguns jogos. Devolve quanto falta. */
export async function readMoreWishes(env: Env, user: User) {
  const time = now();
  const people = await db.claimWishlists(env.DB, user, time, LISTS_AGE);
  if (people.length > 0) {
    const lists = await Promise.all(
      people.map(async ({ id, steamId }) => {
        const items = await fetchWishlist(env, steamId).catch(() => null);
        // Quem falhou volta à fila em alguns minutos, sem travar os outros.
        return { id, items, attemptedAt: items ? time : time - LISTS_AGE + RETRY };
      }),
    );
    await db.saveWishlists(env.DB, lists);
  } else {
    const ids = await db.listStaleWishes(env.DB, user, time - GAMES_AGE, GAMES_PER_STEP);
    if (ids.length > 0) {
      const found = await fetchShopGames(env.STEAM_STORE_URL, ids).catch((error: unknown) => {
        console.warn("Loja da Steam indisponível", error instanceof Error ? error.message : "");
        throw new HttpError(502, "steam_unavailable");
      });
      await db.saveWishlistGames(env.DB, ids, found, time);
    }
  }
  return json({ pending: await countPending(env, user) });
}
