import { ensureGames, names } from "./local";
import type { User } from "./queries";

// SQL da lista de desejos da própria pessoa. Toda consulta filtra pelo usuário autenticado (?1).

const DAY = 24 * 60 * 60;
/** Avisos já vistos e mais velhos que isto são apagados. Os não vistos esperam a pessoa. */
const ALERTS_AGE = 60 * DAY;
const ALERTS_SHOWN = 30;

export type Wish = { appId: number; addedAt: number; name?: string };
export type WishSettings = {
  keepOwned: boolean;
  shareFamily: boolean;
};
const DEFAULTS: WishSettings = { keepOwned: true, shareFamily: false };

const OWNED = `EXISTS (
  SELECT 1 FROM owned_games o WHERE o.user_id = w.user_id AND o.app_id = w.app_id)`;

/** Põe jogos na lista. Os que já estão nela ficam como estavam. Devolve quantos entraram. */
export async function addWishes(db: D1Database, userId: number, wishes: Wish[], limit: number) {
  const rows = JSON.stringify(wishes.map(({ appId, addedAt }) => [appId, addedAt]));
  const [, added] = await db.batch([
    ensureGames(db, names(wishes)),
    db
      .prepare(
        `INSERT INTO user_wishes (user_id, app_id, added_at)
         SELECT ?1, value ->> 0, value ->> 1 FROM json_each(?2)
         WHERE value ->> 0 NOT IN (SELECT app_id FROM owned_games WHERE user_id = ?1)
           AND value ->> 0 NOT IN (SELECT app_id FROM user_wishes WHERE user_id = ?1)
         ORDER BY key
         LIMIT MAX(0, ?3 - (SELECT COUNT(*) FROM user_wishes WHERE user_id = ?1))
         ON CONFLICT DO NOTHING`,
      )
      .bind(userId, rows, limit),
  ]);
  return added?.meta.changes ?? 0;
}

/** Como o jogo está para a pessoa: na lista, na conta dela ou com a lista cheia. */
export async function stateOf(db: D1Database, userId: number, appId: number) {
  const row = await db
    .prepare(
      `SELECT EXISTS (SELECT 1 FROM user_wishes WHERE user_id = ?1 AND app_id = ?2) AS wished,
              EXISTS (SELECT 1 FROM owned_games WHERE user_id = ?1 AND app_id = ?2) AS owned,
              (SELECT COUNT(*) FROM user_wishes WHERE user_id = ?1) AS total`,
    )
    .bind(userId, appId)
    .first<{ wished: number; owned: number; total: number }>();
  return { wished: row?.wished === 1, owned: row?.owned === 1, total: row?.total ?? 0 };
}

/** Os avisos desses jogos continuam no histórico, mas deixam de chamar a atenção. */
export async function removeWishes(db: D1Database, userId: number, appIds: number[]) {
  const ids = JSON.stringify(appIds);
  const chosen = "user_id = ?1 AND app_id IN (SELECT value FROM json_each(?2))";
  await db.batch([
    db.prepare(`DELETE FROM user_wishes WHERE ${chosen}`).bind(userId, ids),
    db.prepare(`UPDATE wish_alerts SET seen = 1 WHERE ${chosen}`).bind(userId, ids),
  ]);
}

/** O que já se sabe do jogo na loja, e de quando é. */
export const readStoreCheck = (db: D1Database, appId: number) =>
  db
    .prepare(
      `SELECT checked_at AS checkedAt, data IS NOT NULL AS listed, data ->> 'name' AS name
       FROM wishlist_games WHERE app_id = ?`,
    )
    .bind(appId)
    .first<{ checkedAt: number; listed: number; name: string | null }>();

export async function readSettings(db: D1Database, userId: number): Promise<WishSettings> {
  const row = await db
    .prepare(
      `SELECT keep_owned AS keepOwned, share_family AS shareFamily
       FROM wish_settings WHERE user_id = ?`,
    )
    .bind(userId)
    .first<{ keepOwned: number; shareFamily: number }>();
  return row ? { keepOwned: row.keepOwned === 1, shareFamily: row.shareFamily === 1 } : DEFAULTS;
}

export async function saveSettings(
  db: D1Database,
  userId: number,
  { keepOwned, shareFamily }: WishSettings,
) {
  await db
    .prepare(
      `INSERT INTO wish_settings (user_id, keep_owned, share_family) VALUES (?1, ?2, ?3)
       ON CONFLICT (user_id) DO UPDATE
       SET keep_owned = excluded.keep_owned, share_family = excluded.share_family`,
    )
    .bind(userId, keepOwned ? 1 : 0, shareFamily ? 1 : 0)
    .run();
}

/**
 * Tira da lista o que foi comprado, só de quem pediu isso. Vale o que está na conta da pessoa: jogo
 * emprestado pela família não conta. Sem "userId", de todos.
 */
export async function dropOwned(db: D1Database, userId: number | null) {
  await db
    .prepare(
      `DELETE FROM user_wishes AS w WHERE (?1 IS NULL OR user_id = ?1)
       AND user_id IN (SELECT user_id FROM wish_settings WHERE keep_owned = 0) AND ${OWNED}`,
    )
    .bind(userId)
    .run();
}

/** Sem "appId", todos os avisos até a data. */
export async function seeAlerts(
  db: D1Database,
  userId: number,
  until: number,
  appId: number | null,
) {
  await db
    .prepare(
      `UPDATE wish_alerts SET seen = 1
       WHERE user_id = ?1 AND at <= ?2 AND seen = 0 AND (?3 IS NULL OR app_id = ?3)`,
    )
    .bind(userId, until, appId)
    .run();
}

export async function deleteOldAlerts(db: D1Database, now: number) {
  await db
    .prepare("DELETE FROM wish_alerts WHERE seen = 1 AND at < ?")
    .bind(now - ALERTS_AGE)
    .run();
}

/** Jogos desejados com preço atrasado, os nunca lidos primeiro. Sem "userId", de todos. */
export async function listStale(
  db: D1Database,
  userId: number | null,
  before: number,
  limit: number,
) {
  const { results } = await db
    .prepare(
      `SELECT DISTINCT w.app_id AS appId, COALESCE(g.checked_at, 0) AS checkedAt
       FROM user_wishes w LEFT JOIN wishlist_games g ON g.app_id = w.app_id
       WHERE (?1 IS NULL OR w.user_id = ?1) AND COALESCE(g.checked_at, 0) <= ?2 AND NOT ${OWNED}
       ORDER BY checkedAt, w.app_id LIMIT ?3`,
    )
    .bind(userId, before, limit)
    .all<{ appId: number }>();
  return results.map(({ appId }) => appId);
}

export async function countStale(db: D1Database, userId: number, before: number) {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS pending
       FROM user_wishes w LEFT JOIN wishlist_games g ON g.app_id = w.app_id
       WHERE w.user_id = ?1 AND COALESCE(g.checked_at, 0) <= ?2 AND NOT ${OWNED}`,
    )
    .bind(userId, before)
    .first<{ pending: number }>();
  return row?.pending ?? 0;
}

/** Jogos e avisos já em texto JSON: montar centenas de objetos no Worker gastaria o plano gratuito. */
export async function readWishes(db: D1Database, user: User, appId: number | null = null) {
  const [items, alerts] = await db.batch<{ items: string }>([
    db
      .prepare(
        `WITH mine AS (
           SELECT * FROM user_wishes w WHERE user_id = ?1 AND (?3 IS NULL OR app_id = ?3)
         ), prices AS (
           SELECT p.app_id, MIN(p.at) AS since, MIN(p.price) AS lowest,
                  MAX(IIF(p.percent = 0, p.at, NULL)) AS full_at, MAX(p.at) AS last_at
           FROM price_changes p JOIN mine w ON w.app_id = p.app_id GROUP BY p.app_id
         )
         SELECT COALESCE(json_group_array(json_object(
           'appId', w.app_id, 'name', g.name, 'imageUrl', g.image_url, 'addedAt', w.added_at,
           'checkedAt', s.checked_at, 'game', json(s.data),
           'lowest', IIF(p.app_id IS NULL, NULL, json_object('price', p.lowest, 'at', (
             SELECT MAX(at) FROM price_changes c WHERE c.app_id = p.app_id AND c.price = p.lowest
           ), 'since', p.since)),
           -- Só se sabe o começo da promoção quando o site viu o preço cheio antes dela.
           'dealSince', IIF(p.last_at > p.full_at, (
             SELECT MIN(at) FROM price_changes c WHERE c.app_id = p.app_id AND c.at > p.full_at
           ), NULL),
           'ownedSince', o.first_seen_at,
           'shared', json(IIF(EXISTS (
             SELECT 1 FROM family_members m JOIN family_apps a ON a.family_id = m.family_id
             WHERE m.steam_id = ?2 AND a.app_id = w.app_id AND a.excluded = 0), 'true', 'false'))
         )), '[]') AS items
         FROM mine w JOIN games g ON g.app_id = w.app_id
         LEFT JOIN wishlist_games s ON s.app_id = w.app_id
         LEFT JOIN prices p ON p.app_id = w.app_id
         LEFT JOIN owned_games o ON o.user_id = w.user_id AND o.app_id = w.app_id
         LEFT JOIN wish_settings k ON k.user_id = w.user_id
         WHERE o.app_id IS NULL OR COALESCE(k.keep_owned, 1) = 1`,
      )
      .bind(user.id, user.steamId, appId),
    db
      .prepare(
        `SELECT COALESCE(json_group_array(json_object(
           'appId', app_id, 'name', name, 'imageUrl', image_url, 'at', at, 'price', price,
           'fullPrice', full_price, 'percent', percent, 'endsAt', ends_at, 'seen', json(IIF(seen = 1, 'true', 'false'))
         )), '[]') AS items FROM (
           -- O preço chega antes da capa do jogo: até lá, vale a que veio com ele.
           SELECT a.app_id, a.at, a.price, a.full_price, a.percent, a.ends_at,
                  -- Comprado: não há mais o que avisar.
                  (a.seen = 1 OR o.app_id IS NOT NULL) AS seen, COALESCE(g.name, s.data ->> 'name') AS name,
                  COALESCE(g.image_url, s.data ->> 'imageUrl') AS image_url
           FROM wish_alerts a JOIN games g ON g.app_id = a.app_id
           LEFT JOIN wishlist_games s ON s.app_id = a.app_id
           LEFT JOIN owned_games o ON o.user_id = a.user_id AND o.app_id = a.app_id
           WHERE a.user_id = ?1 ORDER BY seen, a.at DESC, a.app_id LIMIT ${ALERTS_SHOWN})`,
      )
      .bind(user.id),
  ]);
  return { items: items?.results[0]?.items ?? "[]", alerts: alerts?.results[0]?.items ?? "[]" };
}
