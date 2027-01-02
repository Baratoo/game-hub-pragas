import type { ShopGame } from "../steam";
import type { User } from "./queries";

// SQL da lista de desejos da família. Só entram membros atuais que usam o site, e só o que cada um
// deixa público na Steam.

/** Membros da família de quem pergunta, com conta no site. ?1 é o SteamID, já autenticado. */
const PEOPLE = `people AS (
  SELECT u.id, m.steam_id FROM family_members m JOIN users u ON u.steam_id = m.steam_id
  WHERE m.family_id = (SELECT family_id FROM family_members WHERE steam_id = ?1)
)`;
/**
 * A lista da Steam de cada um e a do site. A do site só entra para quem aceitou mostrá-la à família; a
 * própria pessoa sempre vê a dela. Jogo que a pessoa já comprou deixa de ser desejo.
 */
const WANTED = `${PEOPLE}, wanted AS (
  SELECT p.steam_id, j.value AS app_id
  FROM people p JOIN wishlists w ON w.user_id = p.id JOIN json_each(w.items) j
  UNION
  SELECT p.steam_id, w.app_id
  FROM people p JOIN user_wishes w ON w.user_id = p.id
  LEFT JOIN wish_settings s ON s.user_id = p.id
  WHERE (p.steam_id = ?1 OR s.share_family = 1)
    AND w.app_id NOT IN (SELECT app_id FROM owned_games WHERE user_id = p.id)
)`;

/** Reserva a vez de cada lista atrasada: dois pedidos juntos não repetem a consulta. */
export async function claimWishlists(db: D1Database, user: User, now: number, age: number) {
  const { results } = await db
    .prepare(
      `WITH ${PEOPLE}
       INSERT INTO wishlists (user_id, attempted_at) SELECT id, ?2 FROM people WHERE true
       ON CONFLICT (user_id) DO UPDATE SET attempted_at = excluded.attempted_at
       WHERE attempted_at <= ?2 - ?3
       RETURNING user_id AS id, (SELECT steam_id FROM users WHERE id = user_id) AS steamId`,
    )
    .bind(user.steamId, now, age)
    .all<{ id: number; steamId: string }>();
  return results;
}

/** "items" é null quando a Steam falhou: mantém o que já se sabia. */
export async function saveWishlists(
  db: D1Database,
  lists: { id: number; items: number[] | null; attemptedAt: number }[],
) {
  const rows = lists.map(({ id, items, attemptedAt }) => [
    id,
    items && JSON.stringify(items),
    attemptedAt,
  ]);
  await db
    .prepare(
      `UPDATE wishlists SET items = COALESCE(j.value ->> 1, items), attempted_at = j.value ->> 2
       FROM json_each(?) j WHERE user_id = j.value ->> 0`,
    )
    .bind(JSON.stringify(rows))
    .run();
}

/** Jogos desejados sem dados recentes da loja: os nunca lidos primeiro. */
export async function listStaleWishes(db: D1Database, user: User, before: number, limit: number) {
  const { results } = await db
    .prepare(
      `WITH ${WANTED}
       SELECT DISTINCT w.app_id AS appId, g.checked_at AS checkedAt
       FROM wanted w LEFT JOIN wishlist_games g ON g.app_id = w.app_id
       WHERE COALESCE(g.checked_at, 0) <= ?2 ORDER BY checkedAt IS NOT NULL, checkedAt LIMIT ?3`,
    )
    .bind(user.steamId, before, limit)
    .all<{ appId: number }>();
  return results.map(({ appId }) => appId);
}

/**
 * Guarda o que a loja respondeu e, no mesmo lote, avisa quem quer cada jogo que entrou em promoção e
 * anota o preço que mudou. A ordem importa: os avisos comparam com a leitura anterior.
 */
export async function saveWishlistGames(
  db: D1Database,
  appIds: number[],
  found: Map<number, ShopGame>,
  now: number,
) {
  const rows = appIds.map((id) => [id, found.has(id) ? JSON.stringify(found.get(id)) : null]);
  const prices = JSON.stringify(
    [...found.values()].flatMap(({ appId, price }) =>
      price ? [[appId, price.now, price.percent, price.before, price.endsAt]] : [],
    ),
  );
  const fresh = `fresh AS (
    SELECT value ->> 0 AS app_id, value ->> 1 AS price, value ->> 2 AS percent,
           value ->> 3 AS full_price, value ->> 4 AS ends_at FROM json_each(?2)
  )`;
  await db.batch([
    db
      .prepare(
        // É promoção nova quando o site viu o preço cheio antes dela, ou quando a anterior já tinha
        // vencido. Na primeira leitura não há com o que comparar, e a pessoa acabou de ver o preço.
        `WITH ${fresh}
         INSERT INTO wish_alerts (user_id, app_id, at, price, full_price, percent, ends_at)
         SELECT w.user_id, f.app_id, ?1, f.price, f.full_price, f.percent, f.ends_at
         FROM fresh f
         JOIN price_changes p ON p.app_id = f.app_id
           AND p.at = (SELECT MAX(at) FROM price_changes WHERE app_id = f.app_id)
         JOIN user_wishes w ON w.app_id = f.app_id
         LEFT JOIN wishlist_games g ON g.app_id = f.app_id
         WHERE f.percent > 0 AND COALESCE(f.ends_at, ?1 + 1) > ?1
           AND (p.percent = 0 OR (g.data ->> '$.price.endsAt' <= ?1
                                  AND f.ends_at > g.data ->> '$.price.endsAt'))
           -- O mesmo fim é a mesma promoção, mesmo que o desconto tenha sumido por uma leitura.
           AND NOT EXISTS (SELECT 1 FROM wish_alerts a WHERE a.user_id = w.user_id
                           AND a.app_id = w.app_id AND a.ends_at = f.ends_at)
           AND NOT EXISTS (SELECT 1 FROM owned_games o
                           WHERE o.user_id = w.user_id AND o.app_id = w.app_id)
         ON CONFLICT DO NOTHING`,
      )
      .bind(now, prices),
    db
      .prepare(
        `WITH ${fresh}
         INSERT INTO price_changes (app_id, at, price, percent)
         SELECT f.app_id, ?1, f.price, f.percent FROM fresh f
         LEFT JOIN price_changes p ON p.app_id = f.app_id
           AND p.at = (SELECT MAX(at) FROM price_changes WHERE app_id = f.app_id)
         WHERE p.price IS NOT f.price OR p.percent IS NOT f.percent
         ON CONFLICT DO NOTHING`,
      )
      .bind(now, prices),
    db
      .prepare(
        `INSERT INTO wishlist_games (app_id, data, checked_at)
         SELECT value ->> 0, value ->> 1, ?1 FROM json_each(?2) WHERE true
         ON CONFLICT (app_id) DO UPDATE SET data = excluded.data, checked_at = excluded.checked_at`,
      )
      .bind(now, JSON.stringify(rows)),
  ]);
}

/** Quanto falta ler: listas de pessoas e jogos. */
export async function countPendingWishes(
  db: D1Database,
  user: User,
  listsBefore: number,
  gamesBefore: number,
) {
  const row = await db
    .prepare(
      `WITH ${WANTED}
       SELECT (SELECT COUNT(*) FROM people p LEFT JOIN wishlists w ON w.user_id = p.id
               WHERE COALESCE(w.attempted_at, 0) <= ?2)
            + (SELECT COUNT(DISTINCT w.app_id) FROM wanted w
               LEFT JOIN wishlist_games g ON g.app_id = w.app_id
               WHERE COALESCE(g.checked_at, 0) <= ?3) AS pending`,
    )
    .bind(user.steamId, listsBefore, gamesBefore)
    .first<{ pending: number }>();
  return row?.pending ?? 0;
}

/** Pessoas e jogos já em texto JSON: montar centenas de objetos no Worker gastaria o plano gratuito. */
export async function readWishlist(db: D1Database, user: User) {
  const [people, games] = await db.batch<{ items: string }>([
    db
      .prepare(
        `WITH ${WANTED}
         SELECT COALESCE(json_group_array(json_object(
                  'steamId', p.steam_id, 'total', IIF(w.items IS NULL, NULL, (
                    SELECT COUNT(*) FROM wanted x WHERE x.steam_id = p.steam_id)))), '[]') AS items
         FROM people p LEFT JOIN wishlists w ON w.user_id = p.id`,
      )
      .bind(user.steamId),
    db
      .prepare(
        `WITH ${WANTED}, grouped AS (
           SELECT app_id, json_group_array(steam_id) AS ids FROM wanted GROUP BY app_id
         )
         SELECT COALESCE(json_group_array(json_object(
                  'game', json(g.data), 'wantedBy', json(w.ids))), '[]') AS items
         FROM grouped w JOIN wishlist_games g ON g.app_id = w.app_id WHERE g.data IS NOT NULL`,
      )
      .bind(user.steamId),
  ]);
  return { people: people?.results[0]?.items ?? "[]", games: games?.results[0]?.items ?? "[]" };
}
