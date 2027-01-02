import type { AchievementRow, OwnedGame, PlayerAchievements, SteamFailure } from "../steam-web";
import type { CatalogGame } from "../steam";
import { NOT_REMOVED } from "./games";
import { ensureGames, names } from "./local";

// SQL da biblioteca lida da API da Steam. Dados pessoais só saem com o usuário já autenticado.

export type SyncState = "ok" | SteamFailure;

/** Reserva a vez: devolve false se já houve uma tentativa há pouco, mesmo em paralelo. */
export async function claimSync(db: D1Database, userId: number, now: number, wait: number) {
  const result = await db
    .prepare(
      `INSERT INTO steam_sync (user_id, attempted_at) VALUES (?1, ?2)
       ON CONFLICT (user_id) DO UPDATE SET attempted_at = excluded.attempted_at
       WHERE attempted_at <= ?2 - ?3`,
    )
    .bind(userId, now, wait)
    .run();
  return result.meta.changes > 0;
}

export async function saveSyncFailure(db: D1Database, userId: number, state: SyncState) {
  await db
    .prepare("UPDATE steam_sync SET library_state = ? WHERE user_id = ?")
    .bind(state, userId)
    .run();
}

export async function saveAchievementsState(db: D1Database, userId: number, state: SyncState) {
  await db
    .prepare(
      `UPDATE steam_sync SET achievements_state = ?1
       WHERE user_id = ?2 AND achievements_state IS NOT ?1`,
    )
    .bind(state, userId)
    .run();
}

/**
 * Grava a biblioteca. Só escreve o que mudou, e só na origem 'steam_api'. O que a Steam deixa de
 * informar (NULL) não apaga o que ela já tinha informado. "recent" é null quando essa parte falhou.
 */
export async function saveLibrary(
  db: D1Database,
  userId: number,
  owned: OwnedGame[],
  recent: OwnedGame[] | null,
  now: number,
) {
  const all = new Map(recent?.map((game) => [game.appId, game]));
  // Os recentes não trazem a data; a lista completa, sim.
  for (const game of owned) all.set(game.appId, game);
  const games = [...all.values()];
  const rows = JSON.stringify(
    games.map((game) => [game.appId, game.minutes, game.lastPlayedAt, game.recentMinutes]),
  );
  const ids = JSON.stringify(owned.map((game) => game.appId));
  await db.batch([
    ensureGames(db, names(games)),
    db
      .prepare(
        `INSERT INTO owned_games (user_id, app_id, first_seen_at)
         SELECT ?1, value, ?2 FROM json_each(?3) WHERE true ON CONFLICT DO NOTHING`,
      )
      .bind(userId, now, ids),
    db
      .prepare(
        `DELETE FROM owned_games WHERE user_id = ?
         AND app_id NOT IN (SELECT value FROM json_each(?))`,
      )
      .bind(userId, ids),
    // Jogo que voltou para a conta deixa de contar como removido.
    db
      .prepare(
        `DELETE FROM removed_games WHERE user_id = ?
         AND app_id IN (SELECT value FROM json_each(?))`,
      )
      .bind(userId, ids),
    db
      .prepare(
        `INSERT INTO game_totals
           (user_id, app_id, source, minutes, last_played_at, observed_at, recent_minutes)
         SELECT ?1, value ->> 0, 'steam_api', value ->> 1, value ->> 2, ?2, value ->> 3
         FROM json_each(?3) WHERE ${NOT_REMOVED}
         ON CONFLICT (user_id, app_id, source) DO UPDATE
         SET minutes = COALESCE(excluded.minutes, minutes),
             last_played_at = COALESCE(excluded.last_played_at, last_played_at),
             recent_minutes = excluded.recent_minutes, observed_at = excluded.observed_at
         WHERE COALESCE(excluded.minutes, minutes) IS NOT minutes
            OR COALESCE(excluded.last_played_at, last_played_at) IS NOT last_played_at
            OR excluded.recent_minutes IS NOT recent_minutes`,
      )
      .bind(userId, now, rows),
    ...(recent
      ? [
          db
            .prepare(
              `UPDATE game_totals SET recent_minutes = NULL
               WHERE user_id = ? AND source = 'steam_api' AND recent_minutes IS NOT NULL
                 AND app_id NOT IN (SELECT value ->> 0 FROM json_each(?))`,
            )
            .bind(userId, rows),
        ]
      : []),
    db
      .prepare("UPDATE steam_sync SET synced_at = ?, library_state = 'ok' WHERE user_id = ?")
      .bind(now, userId),
  ]);
}

/** Pessoas com a biblioteca atrasada. Quem chama confere se ainda estão liberadas. */
export async function listDueUsers(db: D1Database, before: number) {
  const { results } = await db
    .prepare(
      `SELECT u.id, u.steam_id AS steamId, u.name,
              EXISTS (SELECT 1 FROM allowed_people a WHERE a.steam_id = u.steam_id) AS invited,
              COALESCE(s.attempted_at, 0) <= ? AS due, s.library_state AS libraryState,
              s.achievements_state AS achievementsState
       FROM users u LEFT JOIN steam_sync s ON s.user_id = u.id
       ORDER BY COALESCE(s.attempted_at, 0), u.id`,
    )
    .bind(before)
    .all<{
      id: number;
      steamId: string;
      name: string | null;
      invited: number;
      due: number;
      libraryState: SyncState | null;
      achievementsState: SyncState | null;
    }>();
  return results;
}

// ---- Conquistas da pessoa

/**
 * Jogos com tempo novo desde a última consulta. ?1 é a pessoa, ?2 quando repetir uma falha, que fica
 * marcada com minutes_seen NULL. Os outros são relidos a cada 30 dias, porque um jogo pode ganhar
 * conquistas sem a pessoa jogar. Não usa o campo da loja: ele diz que não há em jogos que têm.
 */
const PENDING = `
  FROM (SELECT app_id, MAX(minutes) AS minutes, MAX(last_played_at) AS last_at
        FROM game_totals WHERE user_id = ?1 GROUP BY app_id) t
  LEFT JOIN player_progress p ON p.user_id = ?1 AND p.app_id = t.app_id
  WHERE t.minutes > 0
    AND (p.app_id IS NULL OR p.minutes_seen <> t.minutes
         OR ((p.total IS NULL OR p.minutes_seen IS NULL) AND p.checked_at < ?2)
         OR p.checked_at < ?2 - 29 * 86400)`;

export async function listPendingProgress(
  db: D1Database,
  userId: number,
  retryBefore: number,
  limit: number,
) {
  const { results } = await db
    .prepare(
      `SELECT t.app_id AS appId, t.minutes,
              EXISTS (SELECT 1 FROM owned_games o
                      WHERE o.user_id = ?1 AND o.app_id = t.app_id) AS owned,
              p.app_id IS NOT NULL AND (p.total IS NULL OR p.minutes_seen IS NULL) AS retry ${PENDING}
       ORDER BY p.checked_at IS NOT NULL, t.last_at DESC, t.app_id LIMIT ?3`,
    )
    .bind(userId, retryBefore, limit)
    .all<{ appId: number; minutes: number | null; owned: number; retry: number }>();
  return results;
}

export type ProgressResult = {
  appId: number;
  minutes: number | null;
  /** null quando a Steam falhou só neste jogo: mantém o que já se sabia. */
  found: PlayerAchievements | null;
};

/** Com menos conquistas que isso, 100% não prova nada: há jogo online com uma só. */
const ENOUGH_ACHIEVEMENTS = 10;

/** Quando chegou a 100%: a data da última. Zero sem data, e null quando ainda falta alguma. */
const completedAt = ({ total, unlocked }: PlayerAchievements) =>
  total >= ENOUGH_ACHIEVEMENTS && unlocked.length === total
    ? Math.max(0, ...unlocked.map(([, at]) => at ?? 0))
    : null;

export async function saveProgress(
  db: D1Database,
  userId: number,
  results: ProgressResult[],
  now: number,
) {
  if (results.length === 0) return;
  const rows = results.map(({ appId, minutes, found }) => [
    appId,
    found ? minutes : null,
    found ? found.unlocked.length : null,
    found ? found.total : null,
    found ? JSON.stringify(found.unlocked) : null,
    found ? completedAt(found) : null,
  ]);
  await db
    .prepare(
      `INSERT INTO player_progress
         (user_id, app_id, minutes_seen, unlocked, total, items, completed_at, checked_at)
       SELECT ?1, value ->> 0, value ->> 1, value ->> 2, value ->> 3, value ->> 4, value ->> 5, ?2
       FROM json_each(?3) WHERE true
       ON CONFLICT (user_id, app_id) DO UPDATE
       SET minutes_seen = excluded.minutes_seen, checked_at = excluded.checked_at,
           unlocked = COALESCE(excluded.unlocked, unlocked),
           total = COALESCE(excluded.total, total), items = COALESCE(excluded.items, items),
           -- Conquistas novas em uma DLC não desfazem os 100% de antes.
           completed_at = COALESCE(completed_at, excluded.completed_at)`,
    )
    .bind(userId, now, JSON.stringify(rows))
    .run();
}

export async function saveStats(
  db: D1Database,
  userId: number,
  appId: number,
  stats: [string, number][],
  now: number,
) {
  await db
    .prepare(
      `UPDATE player_progress SET stats = ?, stats_checked_at = ? WHERE user_id = ? AND app_id = ?`,
    )
    .bind(JSON.stringify(stats), now, userId, appId)
    .run();
}

/** Situação da sincronização e quantos jogos ainda esperam a consulta das conquistas. */
export async function readSync(
  db: D1Database,
  userId: number,
  retryBefore: number,
  endingsBefore: number,
) {
  const [state, pending, endings] = await db.batch([
    db
      .prepare(
        `SELECT attempted_at AS attemptedAt, synced_at AS syncedAt, library_state AS library,
                achievements_state AS achievements FROM steam_sync WHERE user_id = ?`,
      )
      .bind(userId),
    db.prepare(`SELECT COUNT(*) AS games ${PENDING}`).bind(userId, retryBefore),
    db
      .prepare(`SELECT COUNT(*) AS games ${WITHOUT_ENDINGS} AND p.user_id = ?2`)
      .bind(endingsBefore, userId),
  ]);
  const count = (answer: D1Result | undefined) =>
    (answer?.results[0] as { games: number } | undefined)?.games ?? 0;
  const row = state?.results[0] as
    | {
        attemptedAt: number;
        syncedAt: number | null;
        library: SyncState | null;
        achievements: SyncState | null;
      }
    | undefined;
  return {
    attemptedAt: row?.attemptedAt ?? null,
    syncedAt: row?.syncedAt ?? null,
    library: row?.library ?? null,
    achievements: row?.achievements ?? null,
    pendingAchievements: count(pending),
    pendingEndings: count(endings),
  };
}

// ---- Fim da campanha

/** ?1 é a data a partir da qual a resposta ainda vale. */
const WITHOUT_ENDINGS = `
  FROM player_progress p LEFT JOIN game_details d ON d.app_id = p.app_id
  WHERE p.unlocked > 0 AND COALESCE(d.endings_checked_at, 0) < ?1`;

/**
 * Jogos em que alguém tem conquistas e ainda não se sabe quais delas encerram a campanha, dos lidos
 * por último em diante. A lista muda pouco: volta a ser lida depois de alguns meses. Com "userId", só
 * os dessa pessoa.
 */
export async function gamesWithoutEndings(
  db: D1Database,
  before: number,
  limit: number,
  userId?: number,
) {
  const { results } = await db
    .prepare(
      `SELECT p.app_id AS appId ${WITHOUT_ENDINGS} AND (?3 IS NULL OR p.user_id = ?3)
       GROUP BY p.app_id ORDER BY d.endings_checked_at IS NOT NULL, MAX(p.checked_at) DESC, p.app_id
       LIMIT ?2`,
    )
    .bind(before, limit, userId ?? null)
    .all<{ appId: number }>();
  return results.map((row) => row.appId);
}

/** "endings" é null quando a Steam falhou: mantém o que já se sabia. */
export async function saveEndings(
  db: D1Database,
  results: { appId: number; endings: string[] | null; checkedAt: number }[],
) {
  const rows = results.map(({ appId, endings, checkedAt }) => [
    appId,
    endings && JSON.stringify(endings),
    checkedAt,
  ]);
  await db
    .prepare(
      `INSERT INTO game_details (app_id, checked_at, endings, endings_checked_at)
       SELECT value ->> 0, 0, value ->> 1, value ->> 2 FROM json_each(?1) WHERE true
       ON CONFLICT (app_id) DO UPDATE SET endings = COALESCE(excluded.endings, endings),
         endings_checked_at = excluded.endings_checked_at`,
    )
    .bind(JSON.stringify(rows))
    .run();
}

// ---- Catálogo público, igual para todos

const DAY = 24 * 60 * 60;

/** Jogos sem dados da loja primeiro, do jogado mais recentemente em diante; depois os velhos. */
export async function gamesToCheck(db: D1Database, now: number, limit: number) {
  const { results } = await db
    .prepare(
      `SELECT g.app_id AS appId FROM games g LEFT JOIN game_details d ON d.app_id = g.app_id
       LEFT JOIN (SELECT app_id, MAX(last_played_at) AS last_at FROM game_totals GROUP BY app_id) t
         ON t.app_id = g.app_id
       WHERE d.app_id IS NULL OR d.checked_at < IIF(d.kind IS NULL, ?1, ?2)
          OR (d.kind = 0 AND d.modes IS NULL)
       ORDER BY d.app_id IS NOT NULL, d.checked_at, t.last_at DESC, g.app_id DESC LIMIT ?3`,
    )
    .bind(now - 7 * DAY, now - 30 * DAY, limit)
    .all<{ appId: number }>();
  return results.map((row) => row.appId);
}

/** Guarda o que a loja respondeu. Jogo que saiu da loja mantém o nome e a capa que já tinha. */
export function saveCatalog(
  db: D1Database,
  appIds: number[],
  found: Map<number, CatalogGame>,
  now: number,
) {
  const rows = JSON.stringify(
    appIds.map((id) => {
      const game = found.get(id);
      return game
        ? [
            id,
            game.name,
            game.imageUrl,
            game.kind,
            game.capsuleUrl,
            JSON.stringify(game.tags),
            game.hasAchievements ? 1 : 0,
            JSON.stringify(game.modes),
          ]
        : [id, null, null, null, null, null, null, null];
    }),
  );
  return db.batch([
    db
      .prepare(
        `UPDATE games SET name = COALESCE(j.value ->> 1, name),
                image_url = COALESCE(j.value ->> 2, image_url), checked_at = ?1
         FROM json_each(?2) j WHERE app_id = j.value ->> 0`,
      )
      .bind(now, rows),
    db
      .prepare(
        // Sem resposta da loja, "modes" vira lista vazia: NULL voltaria à fila sem parar.
        `INSERT INTO game_details
           (app_id, kind, capsule_url, tags, has_achievements, modes, checked_at)
         SELECT value ->> 0, value ->> 3, value ->> 4, value ->> 5, value ->> 6,
                COALESCE(value ->> 7, '[]'), ?1
         FROM json_each(?2) WHERE true
         ON CONFLICT (app_id) DO UPDATE
         SET kind = COALESCE(excluded.kind, kind),
             capsule_url = COALESCE(excluded.capsule_url, capsule_url),
             tags = COALESCE(excluded.tags, tags),
             has_achievements = COALESCE(excluded.has_achievements, has_achievements),
             modes = IIF(excluded.kind IS NULL, COALESCE(modes, '[]'), excluded.modes),
             checked_at = excluded.checked_at`,
      )
      .bind(now, rows),
  ]);
}

export function readPage(db: D1Database, appId: number) {
  return db
    .prepare("SELECT page, page_checked_at AS checkedAt FROM game_details WHERE app_id = ?")
    .bind(appId)
    .first<{ page: string | null; checkedAt: number | null }>();
}

export async function savePage(db: D1Database, appId: number, page: string, checkedAt: number) {
  await db
    .prepare("UPDATE game_details SET page = ?, page_checked_at = ? WHERE app_id = ?")
    .bind(page, checkedAt, appId)
    .run();
}

export type Labels = { tags: [number, string][]; categories: [number, string][] };

export async function readLabels(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT kind, items, checked_at AS checkedAt FROM store_labels
       WHERE kind IN ('tags', 'categories')`,
    )
    .all<{ kind: "tags" | "categories"; items: string; checkedAt: number }>();
  if (results.length < 2) return null;
  const read = (kind: string) =>
    JSON.parse(results.find((row) => row.kind === kind)?.items ?? "[]") as [number, string][];
  return {
    labels: { tags: read("tags"), categories: read("categories") } satisfies Labels,
    checkedAt: Math.min(...results.map((row) => row.checkedAt)),
  };
}

export async function saveLabels(
  db: D1Database,
  labels: { tags: unknown[]; categories: unknown[] },
  now: number,
) {
  await db
    .prepare(
      `INSERT INTO store_labels (kind, items, checked_at) VALUES ('tags', ?1, ?3),
       ('categories', ?2, ?3)
       ON CONFLICT (kind) DO UPDATE SET items = excluded.items, checked_at = excluded.checked_at`,
    )
    .bind(JSON.stringify(labels.tags), JSON.stringify(labels.categories), now)
    .run();
}

/** Lista de conquistas do jogo e o que a pessoa desbloqueou, ainda em JSON. */
export async function readAchievements(db: D1Database, userId: number, appId: number) {
  const row = await db
    .prepare(
      `SELECT d.achievements AS list, d.achievements_checked_at AS listCheckedAt, d.endings,
              p.unlocked, p.total, p.items, p.checked_at AS checkedAt, p.minutes_seen AS minutesSeen,
              p.stats, p.stats_checked_at AS statsCheckedAt,
              -- O tempo da família só serve quando a conta e o computador não informam nenhum: assim
              -- minutes_seen é sempre comparado com o mesmo número usado na fila.
              COALESCE(
                NULLIF((SELECT MAX(minutes) FROM game_totals WHERE user_id = ?1 AND app_id = ?2), 0),
                (SELECT minutes FROM family_playtime WHERE user_id = ?1 AND app_id = ?2)) AS minutes,
              EXISTS (SELECT 1 FROM owned_games WHERE user_id = ?1 AND app_id = ?2) AS owned
       FROM games g LEFT JOIN game_details d ON d.app_id = g.app_id
       LEFT JOIN player_progress p ON p.user_id = ?1 AND p.app_id = g.app_id
       WHERE g.app_id = ?2`,
    )
    .bind(userId, appId)
    .first<{
      list: string | null;
      listCheckedAt: number | null;
      endings: string | null;
      unlocked: number | null;
      total: number | null;
      items: string | null;
      checkedAt: number | null;
      minutesSeen: number | null;
      stats: string | null;
      statsCheckedAt: number | null;
      minutes: number | null;
      owned: number;
    }>();
  return row;
}

export async function saveAchievementList(
  db: D1Database,
  appId: number,
  list: AchievementRow[],
  now: number,
) {
  // Cria a linha com data zero: os dados da loja continuam pendentes.
  await db
    .prepare(
      `INSERT INTO game_details (app_id, checked_at, achievements, achievements_checked_at)
       VALUES (?1, 0, ?2, ?3)
       ON CONFLICT (app_id) DO UPDATE SET achievements = excluded.achievements,
         achievements_checked_at = excluded.achievements_checked_at`,
    )
    .bind(appId, JSON.stringify(list), now)
    .run();
}
