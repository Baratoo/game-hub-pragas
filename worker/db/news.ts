import type { NewsItem } from "../steam-web";

// SQL das novidades dos jogos da pessoa.

const DAY = 24 * 60 * 60;
/** Jogos acompanhados: cada um custa uma consulta à Steam. */
const FOLLOWED = 20;
const PER_GAME = 2;
const SHOWN = 6;
const NEWS_AGE = 45 * DAY;

/**
 * Jogados nos últimos dois meses ou que a pessoa deixou em andamento ou pausados. ?1 é a pessoa e ?2,
 * a hora. Abandonado, removido e programa ficam de fora.
 */
const ACTIVE = `active AS (
  SELECT t.app_id FROM (
    SELECT app_id, MAX(last_played_at) AS last_at FROM (
      SELECT app_id, last_played_at FROM game_totals WHERE user_id = ?1
      UNION ALL SELECT app_id, last_played_at FROM family_playtime WHERE user_id = ?1
    ) GROUP BY app_id
  ) t
  LEFT JOIN user_games u ON u.user_id = ?1 AND u.app_id = t.app_id
  LEFT JOIN game_details d ON d.app_id = t.app_id
  WHERE COALESCE(d.kind, 0) = 0 AND u.status IS NOT 'dropped'
    AND (t.last_at > ?2 - ${60 * DAY} OR u.status IN ('playing', 'paused'))
    AND t.app_id NOT IN (SELECT app_id FROM removed_games WHERE user_id = ?1)
  ORDER BY t.last_at DESC, t.app_id LIMIT ${FOLLOWED}
)`;

export async function listStaleNews(db: D1Database, userId: number, now: number, age: number) {
  const { results } = await db
    .prepare(
      `WITH ${ACTIVE}
       SELECT a.app_id AS appId FROM active a LEFT JOIN game_news n ON n.app_id = a.app_id
       WHERE COALESCE(n.checked_at, 0) <= ?2 - ?3`,
    )
    .bind(userId, now, age)
    .all<{ appId: number }>();
  return results.map(({ appId }) => appId);
}

/** "items" é null quando a Steam falhou: mantém o que já se sabia. */
export async function saveNews(
  db: D1Database,
  results: { appId: number; items: NewsItem[] | null; checkedAt: number }[],
) {
  const rows = results.map(({ appId, items, checkedAt }) => [
    appId,
    items && JSON.stringify(items),
    checkedAt,
  ]);
  await db
    .prepare(
      `INSERT INTO game_news (app_id, items, checked_at)
       SELECT value ->> 0, COALESCE(value ->> 1, (
                SELECT items FROM game_news WHERE app_id = value ->> 0), '[]'), value ->> 2
       FROM json_each(?) WHERE true
       ON CONFLICT (app_id) DO UPDATE SET items = excluded.items, checked_at = excluded.checked_at`,
    )
    .bind(JSON.stringify(rows))
    .run();
}

/** As mais novas primeiro, e poucas de cada jogo: um só não toma a lista inteira. */
export async function readNews(db: D1Database, userId: number, now: number) {
  const { results } = await db
    .prepare(
      `WITH ${ACTIVE}, recent AS (
         SELECT a.app_id, j.value ->> 0 AS title, j.value ->> 1 AS url, j.value ->> 2 AS at,
                j.value ->> 3 AS patch,
                ROW_NUMBER() OVER (PARTITION BY a.app_id ORDER BY j.value ->> 2 DESC) AS place
         FROM active a JOIN game_news n ON n.app_id = a.app_id JOIN json_each(n.items) j
         WHERE j.value ->> 2 > ?2 - ${NEWS_AGE}
       )
       SELECT r.app_id AS appId, g.name, g.image_url AS imageUrl, r.title, r.url, r.at, r.patch
       FROM recent r JOIN games g ON g.app_id = r.app_id
       WHERE r.place <= ${PER_GAME} ORDER BY r.at DESC LIMIT ${SHOWN}`,
    )
    .bind(userId, now)
    .all<{
      appId: number;
      name: string | null;
      imageUrl: string | null;
      title: string;
      url: string;
      at: number;
      patch: number;
    }>();
  return results.map((item) => ({ ...item, patch: item.patch === 1 }));
}
