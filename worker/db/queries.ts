// Único lugar com SQL. O D1 não separa os dados por usuário sozinho (não tem RLS):
// toda função que lê ou altera dados pessoais recebe o usuário já autenticado.

export type User = { id: number; steamId: string; name: string | null };

export type SyncSession = {
  appId: number;
  name: string | null;
  startedAt: number;
  endedAt: number;
  source: "history" | "live";
  endApprox: boolean;
};

export type SessionRow = {
  id: number;
  appId: number;
  name: string | null;
  imageUrl: string | null;
  startedAt: number;
  endedAt: number;
  source: "history" | "live";
  endApprox: number;
};

/** 1 quando a pessoa foi liberada pela página Configurações. */
const INVITED = "EXISTS (SELECT 1 FROM allowed_people a WHERE a.steam_id = u.steam_id) AS invited";

// ---- Entrada no site

/** Devolve false se esta resposta da Steam já foi usada. */
export async function useNonce(db: D1Database, nonce: string, expiresAt: number) {
  const result = await db
    .prepare("INSERT INTO login_nonces (nonce, expires_at) VALUES (?, ?) ON CONFLICT DO NOTHING")
    .bind(nonce, expiresAt)
    .run();
  return result.meta.changes === 1;
}

export async function saveUser(db: D1Database, steamId: string, name: string | null, now: number) {
  const row = await db
    .prepare(
      `INSERT INTO users (steam_id, name, created_at) VALUES (?, ?, ?)
       ON CONFLICT (steam_id) DO UPDATE SET name = COALESCE(excluded.name, name)
       RETURNING id`,
    )
    .bind(steamId, name, now)
    .first<{ id: number }>();
  if (!row) throw new Error("usuário não gravado");
  return row.id;
}

export async function createWebSession(
  db: D1Database,
  userId: number,
  tokenHash: string,
  expiresAt: number,
) {
  await db
    .prepare("INSERT INTO web_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(tokenHash, userId, expiresAt)
    .run();
}

export function findWebUser(db: D1Database, tokenHash: string, now: number) {
  return db
    .prepare(
      `SELECT u.id, u.steam_id AS steamId, u.name, ${INVITED} FROM web_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, now)
    .first<User & { invited: number }>();
}

export async function deleteWebSession(db: D1Database, tokenHash: string) {
  await db.prepare("DELETE FROM web_sessions WHERE token_hash = ?").bind(tokenHash).run();
}

// ---- Coletor

export async function createPairingCode(
  db: D1Database,
  userId: number,
  code: { hash: string; challenge: string; deviceName: string; expiresAt: number },
) {
  await db
    .prepare(
      `INSERT INTO pairing_codes (code_hash, user_id, challenge, device_name, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(code.hash, userId, code.challenge, code.deviceName, code.expiresAt)
    .run();
}

/** Apaga e devolve o código em um só passo: ele serve uma única vez. */
export function takePairingCode(db: D1Database, codeHash: string, now: number) {
  return db
    .prepare(
      `DELETE FROM pairing_codes WHERE code_hash = ? AND expires_at > ?
       RETURNING user_id AS userId, challenge, device_name AS deviceName`,
    )
    .bind(codeHash, now)
    .first<{ userId: number; challenge: string; deviceName: string }>();
}

export async function createDevice(
  db: D1Database,
  userId: number,
  name: string,
  tokenHash: string,
  now: number,
) {
  await db
    .prepare("INSERT INTO devices (user_id, name, token_hash, created_at) VALUES (?, ?, ?, ?)")
    .bind(userId, name, tokenHash, now)
    .run();
}

export function findUser(db: D1Database, userId: number) {
  return db
    .prepare("SELECT id, steam_id AS steamId, name FROM users WHERE id = ?")
    .bind(userId)
    .first<User>();
}

export function findDeviceUser(db: D1Database, tokenHash: string) {
  return db
    .prepare(
      `SELECT u.id, u.steam_id AS steamId, u.name, d.id AS deviceId, ${INVITED} FROM devices d
       JOIN users u ON u.id = d.user_id WHERE d.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<User & { deviceId: number; invited: number }>();
}

export async function listDevices(db: D1Database, userId: number) {
  const { results } = await db
    .prepare(
      `SELECT id, name, created_at AS createdAt, last_seen_at AS lastSeenAt
       FROM devices WHERE user_id = ? ORDER BY id`,
    )
    .bind(userId)
    .all<{ id: number; name: string; createdAt: number; lastSeenAt: number | null }>();
  return results;
}

export async function deleteDevice(db: D1Database, userId: number, deviceId: number) {
  const result = await db
    .prepare("DELETE FROM devices WHERE id = ? AND user_id = ?")
    .bind(deviceId, userId)
    .run();
  return result.meta.changes > 0;
}

// ---- Sessões de jogo

/**
 * Grava um lote. Reenviar não duplica: usuário, jogo e início são únicos. Uma sessão
 * que cresceu tem o fim atualizado, e outra do mesmo jogo no mesmo horário é ignorada.
 */
export async function saveSessions(
  db: D1Database,
  userId: number,
  deviceId: number,
  sessions: SyncSession[],
  now: number,
) {
  // Um único parâmetro JSON evita o limite de 100 parâmetros por consulta do D1.
  const rows = JSON.stringify(
    sessions.map((s) => [s.appId, s.name, s.startedAt, s.endedAt, s.source, s.endApprox ? 1 : 0]),
  );
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO games (app_id, name)
         SELECT value ->> 0, MAX(value ->> 1) FROM json_each(?) WHERE true GROUP BY value ->> 0
         ON CONFLICT (app_id) DO UPDATE SET name = COALESCE(name, excluded.name)
         WHERE name IS NULL AND excluded.name IS NOT NULL`,
      )
      .bind(rows),
    db
      .prepare(
        `INSERT INTO play_sessions (user_id, app_id, started_at, ended_at, source, end_approx)
         SELECT ?1, value ->> 0, value ->> 2, value ->> 3, value ->> 4, value ->> 5
         FROM json_each(?2)
         WHERE NOT EXISTS (
           SELECT 1 FROM play_sessions p
           WHERE p.user_id = ?1 AND p.app_id = value ->> 0 AND p.started_at <> value ->> 2
             AND p.started_at < value ->> 3 AND p.ended_at > value ->> 2
         )
         ON CONFLICT (user_id, app_id, started_at) DO UPDATE
         SET ended_at = excluded.ended_at, end_approx = excluded.end_approx
         WHERE excluded.ended_at > ended_at`,
      )
      .bind(userId, rows),
    db
      .prepare("UPDATE devices SET last_seen_at = ? WHERE id = ? AND user_id = ?")
      .bind(now, deviceId, userId),
  ]);
  return results[1]?.meta.changes ?? 0;
}

export async function listSessions(
  db: D1Database,
  userId: number,
  before: { startedAt: number; id: number } | null,
  limit: number,
) {
  const { results } = await db
    .prepare(
      `SELECT s.id, s.app_id AS appId, g.name, g.image_url AS imageUrl,
              s.started_at AS startedAt, s.ended_at AS endedAt, s.source, s.end_approx AS endApprox
       FROM play_sessions s JOIN games g ON g.app_id = s.app_id
       WHERE s.user_id = ?1 AND (s.started_at, s.id) < (?2, ?3)
       ORDER BY s.started_at DESC, s.id DESC LIMIT ?4`,
    )
    .bind(
      userId,
      before?.startedAt ?? Number.MAX_SAFE_INTEGER,
      before?.id ?? Number.MAX_SAFE_INTEGER,
      limit,
    )
    .all<SessionRow>();
  return results;
}

export async function summarize(db: D1Database, userId: number) {
  return db
    .prepare(
      `SELECT COUNT(*) AS sessions, COUNT(DISTINCT app_id) AS games,
              COALESCE(SUM(ended_at - started_at), 0) AS seconds
       FROM play_sessions WHERE user_id = ?`,
    )
    .bind(userId)
    .first<{ sessions: number; games: number; seconds: number }>();
}

// ---- Jogos e limpeza (sem dados pessoais)

export async function gamesToCheck(db: D1Database, retryBefore: number, limit: number) {
  const { results } = await db
    .prepare(
      `SELECT app_id AS appId FROM games
       WHERE image_url IS NULL AND (checked_at IS NULL OR checked_at < ?)
       ORDER BY checked_at IS NOT NULL, app_id DESC LIMIT ?`,
    )
    .bind(retryBefore, limit)
    .all<{ appId: number }>();
  return results.map((row) => row.appId);
}

/** Guarda o que a loja respondeu. Jogo sem resposta só fica marcado como consultado. */
export async function saveGames(
  db: D1Database,
  appIds: number[],
  found: Map<number, { name: string; imageUrl: string }>,
  now: number,
) {
  const rows = appIds.map((id) => [
    id,
    found.get(id)?.name ?? null,
    found.get(id)?.imageUrl ?? null,
  ]);
  await db
    .prepare(
      `UPDATE games SET name = COALESCE(j.value ->> 1, name), image_url = j.value ->> 2,
              checked_at = ?1
       FROM json_each(?2) j WHERE app_id = j.value ->> 0`,
    )
    .bind(now, JSON.stringify(rows))
    .run();
}

export async function deleteExpired(db: D1Database, now: number) {
  await db.batch(
    ["web_sessions", "login_nonces", "pairing_codes"].map((table) =>
      db.prepare(`DELETE FROM ${table} WHERE expires_at <= ?`).bind(now),
    ),
  );
}
