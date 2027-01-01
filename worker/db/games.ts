import { isFamilyGame } from "./family";
import type { User } from "./queries";

export const STATUSES = ["want", "playing", "finished", "paused", "dropped"] as const;
export type GameStatus = (typeof STATUSES)[number];

/**
 * Todo jogo que já apareceu para a pessoa, em qualquer origem. ?1 é a pessoa. Jogo da conta Steam
 * sempre tem linha em game_totals. O D1 aceita no máximo cinco partes em um UNION: já são cinco.
 */
export const KNOWN_GAMES = `
  SELECT app_id FROM game_totals WHERE user_id = ?1
  UNION SELECT app_id FROM family_games WHERE user_id = ?1
  UNION SELECT app_id FROM play_sessions WHERE user_id = ?1
  UNION SELECT i.app_id FROM installed_games i JOIN devices d ON d.id = i.device_id WHERE d.user_id = ?1
  UNION SELECT w.app_id FROM workshop_items w JOIN devices d ON d.id = w.device_id WHERE d.user_id = ?1`;

/** Também aceita jogo que só aparece em instalações antigas: ele tem página, mas não estado. */
export async function isKnownGame(db: D1Database, user: User, appId: number) {
  const row = await db
    .prepare(
      `SELECT 1 AS found WHERE ?2 IN (${KNOWN_GAMES})
       OR EXISTS (SELECT 1 FROM install_events WHERE user_id = ?1 AND app_id = ?2)`,
    )
    .bind(user.id, appId)
    .first();
  return row !== null || isFamilyGame(db, user.steamId, appId);
}

/** Só aceita jogo que já é da pessoa. Devolve false para os outros. */
export async function saveUserGame(
  db: D1Database,
  user: User,
  appId: number,
  choice: { favorite: boolean; status: GameStatus | null },
  now: number,
) {
  const shared = await isFamilyGame(db, user.steamId, appId);
  const result = await db
    .prepare(
      `INSERT INTO user_games (user_id, app_id, favorite, status, updated_at)
       SELECT ?1, ?2, ?3, ?4, ?5 WHERE ?6 OR ?2 IN (${KNOWN_GAMES})
       ON CONFLICT (user_id, app_id) DO UPDATE
       SET favorite = excluded.favorite, status = excluded.status, updated_at = excluded.updated_at`,
    )
    .bind(user.id, appId, choice.favorite ? 1 : 0, choice.status, now, shared ? 1 : 0)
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

/**
 * Quando a pessoa terminou a campanha: pela conquista que a encerra ou por ter chegado a 100%. Zero
 * quando a Steam não informa a data; NULL quando não há prova. "r" é player_progress e "d",
 * game_details.
 */
export const CAMPAIGN_ENDED = `COALESCE(
  (SELECT MIN(COALESCE(i.value ->> 1, 0)) FROM json_each(r.items) i
   WHERE i.value ->> 0 IN (SELECT value FROM json_each(d.endings))), r.completed_at)`;

/**
 * Jogos finalizados, do último ao primeiro: marcados pela pessoa ou com prova do fim da
 * campanha. Não precisam de sessão: valem também os de antes do site.
 */
export async function listFinished(db: D1Database, userId: number, limit: number) {
  const { results } = await db
    .prepare(
      `SELECT app_id AS appId FROM (
         SELECT COALESCE(r.app_id, u.app_id) AS app_id, u.status, u.updated_at AS chosen_at,
                ${CAMPAIGN_ENDED} AS ended_at
         FROM (SELECT app_id FROM player_progress WHERE user_id = ?1 AND unlocked > 0
               UNION SELECT app_id FROM user_games WHERE user_id = ?1 AND status = 'finished') k
         LEFT JOIN player_progress r ON r.user_id = ?1 AND r.app_id = k.app_id
         LEFT JOIN user_games u ON u.user_id = ?1 AND u.app_id = k.app_id
         LEFT JOIN game_details d ON d.app_id = k.app_id
       )
       WHERE app_id NOT IN (SELECT app_id FROM removed_games WHERE user_id = ?1)
         AND (status = 'finished' OR (ended_at IS NOT NULL
           AND (status IS NULL OR (status <> 'dropped' AND ended_at > chosen_at))))
       ORDER BY COALESCE(NULLIF(ended_at, 0), chosen_at, 0) DESC, app_id LIMIT ?2`,
    )
    .bind(userId, limit)
    .all<{ appId: number }>();
  return results.map(({ appId }) => appId);
}

/** Inclui os removidos: jogo que a pessoa tirou da biblioteca não volta como sugestão. */
export async function listKnownIds(db: D1Database, userId: number) {
  const answers = await db.batch<{ app_id: number }>([
    db.prepare(KNOWN_GAMES).bind(userId),
    db.prepare("SELECT app_id FROM removed_games WHERE user_id = ?").bind(userId),
  ]);
  return new Set(answers.flatMap(({ results }) => results.map((row) => row.app_id)));
}

export async function listRemovedIds(db: D1Database, userId: number) {
  const { results } = await db
    .prepare("SELECT app_id AS appId FROM removed_games WHERE user_id = ?")
    .bind(userId)
    .all<{ appId: number }>();
  return results.map(({ appId }) => appId);
}

/** Condição para gravar um item de json_each: o jogo não foi removido. ?1 é a pessoa. */
export const NOT_REMOVED =
  "value ->> 0 NOT IN (SELECT app_id FROM removed_games WHERE user_id = ?1)";

/**
 * Jogar de novo depois da remoção traz o jogo de volta. Cada item é [jogo, qualquer coisa, data].
 * Deve vir antes da gravação, no mesmo lote.
 */
export const restorePlayed = (db: D1Database, userId: number, rows: string) =>
  db
    .prepare(
      `DELETE FROM removed_games WHERE user_id = ?1 AND EXISTS (
         SELECT 1 FROM json_each(?2) WHERE value ->> 0 = app_id AND value ->> 2 > removed_at)`,
    )
    .bind(userId, rows);
