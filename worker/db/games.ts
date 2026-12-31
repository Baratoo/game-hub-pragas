export const STATUSES = ["want", "playing", "finished", "paused", "dropped"] as const;
export type GameStatus = (typeof STATUSES)[number];

/** Todo jogo que já apareceu para a pessoa, em qualquer origem. ?1 é a pessoa. */
export const KNOWN_GAMES = `
  SELECT app_id FROM game_totals WHERE user_id = ?1 AND source = 'steam_local'
  UNION SELECT app_id FROM family_games WHERE user_id = ?1
  UNION SELECT app_id FROM play_sessions WHERE user_id = ?1
  UNION SELECT i.app_id FROM installed_games i JOIN devices d ON d.id = i.device_id WHERE d.user_id = ?1
  UNION SELECT w.app_id FROM workshop_items w JOIN devices d ON d.id = w.device_id WHERE d.user_id = ?1`;

/** Só aceita jogo que já é da pessoa. Devolve false para os outros. */
export async function saveUserGame(
  db: D1Database,
  userId: number,
  appId: number,
  choice: { favorite: boolean; status: GameStatus | null },
  now: number,
) {
  const result = await db
    .prepare(
      `INSERT INTO user_games (user_id, app_id, favorite, status, updated_at)
       SELECT ?1, ?2, ?3, ?4, ?5 WHERE ?2 IN (${KNOWN_GAMES})
       ON CONFLICT (user_id, app_id) DO UPDATE
       SET favorite = excluded.favorite, status = excluded.status, updated_at = excluded.updated_at`,
    )
    .bind(userId, appId, choice.favorite ? 1 : 0, choice.status, now)
    .run();
  return result.meta.changes > 0;
}

export type PlayedGame = {
  appId: number;
  name: string | null;
  /** Tempo jogado, valendo menos quanto mais antigo: metade depois de 90 dias. */
  weight: number;
  status: GameStatus | null;
};

/** Jogos com sessão, do mais recente ao mais antigo. */
export async function listPlayed(db: D1Database, userId: number, now: number) {
  const { results } = await db
    .prepare(
      `SELECT s.app_id AS appId, g.name, u.status,
              SUM((s.ended_at - s.started_at) / (1 + MAX(0, ?2 - s.started_at) / 7776000.0)) AS weight
       FROM play_sessions s JOIN games g ON g.app_id = s.app_id
       LEFT JOIN user_games u ON u.user_id = s.user_id AND u.app_id = s.app_id
       WHERE s.user_id = ?1
       GROUP BY s.app_id ORDER BY MAX(s.ended_at) DESC`,
    )
    .bind(userId, now)
    .all<PlayedGame>();
  return results;
}

export async function listKnownIds(db: D1Database, userId: number) {
  const { results } = await db.prepare(KNOWN_GAMES).bind(userId).all<{ app_id: number }>();
  return new Set(results.map((row) => row.app_id));
}
