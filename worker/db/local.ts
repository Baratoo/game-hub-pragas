import { type GameStatus, KNOWN_GAMES, NOT_REMOVED, restorePlayed } from "./games";

// SQL dos dados lidos no computador. Toda função recebe o usuário já autenticado.

export type InstalledGame = {
  appId: number;
  name: string | null;
  sizeBytes: number;
  updatedAt: number | null;
  license: "own" | "family" | null;
};
export type GameTotal = { appId: number; minutes: number | null; lastPlayedAt: number | null };
export type FamilyGame = { appId: number; firstUsedAt: number; lastUsedAt: number };
export type InstallEvent = { appId: number; kind: "installed" | "uninstalled"; at: number };
export type WorkshopItem = { itemId: string; updatedAt: number | null; subscribed: boolean };

type Owner = { userId: number; deviceId: number };
type Contact = Owner & { version: string | null };

/** Garante que o jogo exista antes de ser citado. Completa o nome, sem trocar um já conhecido. */
export const ensureGames = (db: D1Database, rows: string) =>
  db
    .prepare(
      `INSERT INTO games (app_id, name)
       SELECT value ->> 0, MAX(value ->> 1) FROM json_each(?) WHERE true GROUP BY value ->> 0
       ON CONFLICT (app_id) DO UPDATE SET name = excluded.name
       WHERE name IS NULL AND excluded.name IS NOT NULL`,
    )
    .bind(rows);

export const names = (items: { appId: number; name?: string | null }[]) =>
  JSON.stringify(items.map((item) => [item.appId, item.name ?? null]));

/**
 * Marca o contato e retira o registro antigo deste mesmo computador, criado antes de reconectar.
 */
export async function touchComputer(db: D1Database, owner: Contact, computer: string, now: number) {
  await db.batch([
    db
      .prepare(
        "UPDATE devices SET computer = ?, last_seen_at = ?, version = ? WHERE id = ? AND user_id = ?",
      )
      .bind(computer, now, owner.version, owner.deviceId, owner.userId),
    db
      .prepare("DELETE FROM devices WHERE user_id = ? AND computer = ? AND id < ?")
      .bind(owner.userId, computer, owner.deviceId),
  ]);
}

/** A lista representa o estado atual do computador: o que não veio foi desinstalado. */
export async function replaceInstalled(db: D1Database, owner: Owner, items: InstalledGame[]) {
  const rows = JSON.stringify(
    items.map((item) => [item.appId, item.sizeBytes, item.updatedAt, item.license]),
  );
  await db.batch([
    ensureGames(db, names(items)),
    db
      .prepare(
        `DELETE FROM installed_games WHERE device_id = ?
         AND app_id NOT IN (SELECT value ->> 0 FROM json_each(?))`,
      )
      .bind(owner.deviceId, rows),
    db
      .prepare(
        `INSERT INTO installed_games (device_id, app_id, size_bytes, updated_at, license)
         SELECT ?2, value ->> 0, value ->> 1, value ->> 2, value ->> 3 FROM json_each(?3)
         WHERE ${NOT_REMOVED}
         ON CONFLICT (device_id, app_id) DO UPDATE
         SET size_bytes = excluded.size_bytes, updated_at = excluded.updated_at,
             license = excluded.license
         WHERE size_bytes <> excluded.size_bytes OR updated_at IS NOT excluded.updated_at
            OR license IS NOT excluded.license`,
      )
      .bind(owner.userId, owner.deviceId, rows),
  ]);
}

export async function replaceWorkshop(
  db: D1Database,
  owner: Owner,
  appId: number,
  items: WorkshopItem[],
) {
  const rows = JSON.stringify(
    items.map((item) => [item.itemId, item.updatedAt, item.subscribed ? 1 : 0]),
  );
  await db.batch([
    ensureGames(db, names([{ appId }])),
    db
      .prepare(
        `DELETE FROM workshop_items WHERE device_id = ? AND app_id = ?
         AND item_id NOT IN (SELECT value ->> 0 FROM json_each(?))`,
      )
      .bind(owner.deviceId, appId, rows),
    db
      .prepare(
        `INSERT INTO workshop_items (device_id, app_id, item_id, updated_at, subscribed)
         SELECT ?2, ?3, value ->> 0, value ->> 1, value ->> 2 FROM json_each(?4)
         WHERE ?3 NOT IN (SELECT app_id FROM removed_games WHERE user_id = ?1)
         ON CONFLICT (device_id, app_id, item_id) DO UPDATE
         SET updated_at = excluded.updated_at, subscribed = excluded.subscribed
         WHERE updated_at IS NOT excluded.updated_at OR subscribed <> excluded.subscribed`,
      )
      .bind(owner.userId, owner.deviceId, appId, rows),
  ]);
}

/**
 * O total só cresce. Em dois computadores, um pode estar desatualizado: vale o maior.
 * Só mexe na origem 'steam_local'.
 */
export async function saveLocalTotals(
  db: D1Database,
  owner: Owner,
  items: GameTotal[],
  now: number,
) {
  const rows = JSON.stringify(items.map((item) => [item.appId, item.minutes, item.lastPlayedAt]));
  await db.batch([
    ensureGames(db, names(items)),
    restorePlayed(db, owner.userId, rows),
    db
      .prepare(
        `INSERT INTO game_totals (user_id, app_id, source, minutes, last_played_at, observed_at)
         SELECT ?1, value ->> 0, 'steam_local', value ->> 1, value ->> 2, ?2
         FROM json_each(?3) WHERE ${NOT_REMOVED}
         ON CONFLICT (user_id, app_id, source) DO UPDATE
         SET minutes = NULLIF(MAX(COALESCE(minutes, -1), COALESCE(excluded.minutes, -1)), -1),
             last_played_at =
               NULLIF(MAX(COALESCE(last_played_at, 0), COALESCE(excluded.last_played_at, 0)), 0),
             observed_at = excluded.observed_at
         WHERE COALESCE(excluded.minutes, -1) > COALESCE(minutes, -1)
            OR COALESCE(excluded.last_played_at, 0) > COALESCE(last_played_at, 0)`,
      )
      .bind(owner.userId, now, rows),
  ]);
}

export async function saveFamilyGames(db: D1Database, owner: Owner, items: FamilyGame[]) {
  const rows = JSON.stringify(items.map((item) => [item.appId, item.firstUsedAt, item.lastUsedAt]));
  await db.batch([
    ensureGames(db, names(items)),
    restorePlayed(db, owner.userId, rows),
    db
      .prepare(
        `INSERT INTO family_games (user_id, app_id, first_used_at, last_used_at)
         SELECT ?1, value ->> 0, value ->> 1, value ->> 2 FROM json_each(?2)
         WHERE ${NOT_REMOVED}
         ON CONFLICT (user_id, app_id) DO UPDATE
         SET first_used_at = MIN(first_used_at, excluded.first_used_at),
             last_used_at = MAX(last_used_at, excluded.last_used_at)
         WHERE excluded.first_used_at < first_used_at OR excluded.last_used_at > last_used_at`,
      )
      .bind(owner.userId, rows),
  ]);
}

export async function saveInstallEvents(db: D1Database, owner: Owner, items: InstallEvent[]) {
  const rows = JSON.stringify(items.map((item) => [item.appId, item.kind, item.at]));
  await db.batch([
    ensureGames(db, names(items)),
    db
      .prepare(
        `INSERT INTO install_events (user_id, app_id, kind, happened_at)
         SELECT ?1, value ->> 0, value ->> 1, value ->> 2 FROM json_each(?2)
         WHERE ${NOT_REMOVED}
         ON CONFLICT DO NOTHING`,
      )
      .bind(owner.userId, rows),
  ]);
}

/** Tudo o que se sabe de cada jogo, com cada origem separada. Nada é somado entre origens. */
export async function listLocalGames(db: D1Database, userId: number) {
  const [games, installed, workshop, events] = await db.batch([
    db
      .prepare(
        `WITH known AS (${KNOWN_GAMES}
         ), played AS (
           SELECT app_id, COUNT(*) AS sessions, SUM(ended_at - started_at) AS seconds,
                  MAX(ended_at) AS last_at
           FROM play_sessions WHERE user_id = ?1 GROUP BY app_id
         )
         SELECT g.app_id AS appId, g.name, g.image_url AS imageUrl,
                t.minutes AS steamMinutes, t.last_played_at AS steamLastPlayedAt,
                t.observed_at AS steamObservedAt,
                p.sessions, p.seconds, p.last_at AS sessionLastAt,
                a.minutes AS apiMinutes, a.recent_minutes AS apiRecentMinutes,
                a.last_played_at AS apiLastPlayedAt, a.observed_at AS apiObservedAt,
                o.app_id IS NOT NULL AS owned, o.first_seen_at AS addedAt, d.kind, d.capsule_url AS capsuleUrl, d.tags,
                r.unlocked, r.total,
                f.first_used_at AS familyFirstAt, f.last_used_at AS familyLastAt,
                COALESCE(u.favorite, 0) AS favorite, u.status, u.updated_at AS chosenAt,
                -- Data da conquista que encerra a campanha: zero quando a Steam não a informa e
                -- NULL quando a pessoa não a tem ou quando não se sabe qual é.
                (SELECT MIN(COALESCE(i.value ->> 1, 0)) FROM json_each(r.items) i
                 WHERE i.value ->> 0 IN (SELECT value FROM json_each(d.endings))) AS campaignEndedAt
         FROM known k JOIN games g ON g.app_id = k.app_id
         LEFT JOIN game_totals t
           ON t.user_id = ?1 AND t.app_id = k.app_id AND t.source = 'steam_local'
         LEFT JOIN game_totals a
           ON a.user_id = ?1 AND a.app_id = k.app_id AND a.source = 'steam_api'
         LEFT JOIN owned_games o ON o.user_id = ?1 AND o.app_id = k.app_id
         LEFT JOIN game_details d ON d.app_id = k.app_id
         LEFT JOIN player_progress r ON r.user_id = ?1 AND r.app_id = k.app_id
         LEFT JOIN played p ON p.app_id = k.app_id
         LEFT JOIN family_games f ON f.user_id = ?1 AND f.app_id = k.app_id
         LEFT JOIN user_games u ON u.user_id = ?1 AND u.app_id = k.app_id
         ORDER BY MAX(COALESCE(t.last_played_at, 0), COALESCE(a.last_played_at, 0),
                      COALESCE(p.last_at, 0)) DESC, g.app_id`,
      )
      .bind(userId),
    db
      .prepare(
        `SELECT i.app_id AS appId, d.name AS computer, i.size_bytes AS sizeBytes, i.license
         FROM installed_games i JOIN devices d ON d.id = i.device_id
         WHERE d.user_id = ? ORDER BY d.id`,
      )
      .bind(userId),
    db
      .prepare(
        `SELECT w.app_id AS appId, COUNT(DISTINCT w.item_id) AS items,
                COUNT(DISTINCT CASE WHEN w.subscribed = 1 THEN w.item_id END) AS subscribed
         FROM workshop_items w JOIN devices d ON d.id = w.device_id
         WHERE d.user_id = ? GROUP BY w.app_id`,
      )
      .bind(userId),
    db
      .prepare(
        `SELECT e.app_id AS appId, g.name, g.image_url AS imageUrl, e.kind, e.happened_at AS at
         FROM install_events e JOIN games g ON g.app_id = e.app_id
         WHERE e.user_id = ? ORDER BY e.happened_at DESC, e.app_id LIMIT 1000`,
      )
      .bind(userId),
  ]);
  return {
    games: (games?.results ?? []) as LocalGameRow[],
    installed: (installed?.results ?? []) as InstalledRow[],
    workshop: (workshop?.results ?? []) as WorkshopRow[],
    events: (events?.results ?? []) as (InstallEvent & {
      name: string | null;
      imageUrl: string | null;
    })[],
  };
}

export type LocalGameRow = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  steamMinutes: number | null;
  steamLastPlayedAt: number | null;
  steamObservedAt: number | null;
  apiMinutes: number | null;
  apiRecentMinutes: number | null;
  apiLastPlayedAt: number | null;
  apiObservedAt: number | null;
  owned: number;
  addedAt: number | null;
  kind: number | null;
  capsuleUrl: string | null;
  tags: string | null;
  unlocked: number | null;
  total: number | null;
  sessions: number | null;
  seconds: number | null;
  sessionLastAt: number | null;
  favorite: number;
  status: GameStatus | null;
  chosenAt: number | null;
  campaignEndedAt: number | null;
  familyFirstAt: number | null;
  familyLastAt: number | null;
};
type InstalledRow = {
  appId: number;
  computer: string;
  sizeBytes: number;
  license: "own" | "family" | null;
};
type WorkshopRow = { appId: number; items: number; subscribed: number };
