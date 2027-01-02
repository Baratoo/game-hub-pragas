import * as db from "./db/news";
import type { User } from "./db/queries";
import { json, now } from "./http";
import { fetchNews } from "./steam-web";

// Novidades dos jogos que a pessoa está jogando. Lidas quando alguém abre o Início, poucos jogos por
// pedido. O texto é o do estúdio: só guardamos título, endereço e data.

const HOUR = 60 * 60;
const AGE = 3 * HOUR;
const RETRY = HOUR;
const GAMES_PER_STEP = 5;

export async function getNews(env: Env, user: User) {
  const time = now();
  const [items, stale] = await Promise.all([
    db.readNews(env.DB, user.id, time),
    db.listStaleNews(env.DB, user.id, time, AGE),
  ]);
  return json({ items, pending: stale.length });
}

/** Lê as novidades de alguns jogos. Devolve quantos faltam. */
export async function readMoreNews(env: Env, user: User) {
  const time = now();
  const stale = await db.listStaleNews(env.DB, user.id, time, AGE);
  const batch = stale.slice(0, GAMES_PER_STEP);
  if (batch.length > 0) {
    const results = await Promise.all(
      batch.map(async (appId) => {
        const items = await fetchNews(env, appId).catch(() => null);
        // Um jogo com falha volta à fila em uma hora, sem travar os outros.
        return { appId, items, checkedAt: items ? time : time - AGE + RETRY };
      }),
    );
    await db.saveNews(env.DB, results);
  }
  return json({ pending: stale.length - batch.length });
}
