import { ensureGames, names } from "./local";
import type { User } from "./queries";

// SQL da Família Steam. Quem não está em family_members não lê nem altera nada de uma família.

export type FamilyMember = { steamId: string; joinedAt: number | null };
export type FamilyGroup = { id: string; name: string; observedAt: number; members: FamilyMember[] };
export type FamilyApp = {
  appId: number;
  name: string;
  capsule: string | null;
  owners: string[];
  excluded: number;
};
export type FamilyPlaytime = {
  appId: number;
  minutes: number | null;
  lastPlayedAt: number | null;
};
export type Profile = { steamId: string; name: string; avatarUrl: string | null };

const CAPSULES = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
/** Família atual de quem pergunta. ?1 é o SteamID, já autenticado. */
const MINE = "(SELECT family_id FROM family_members WHERE steam_id = ?1)";

/**
 * Grava a família e os membros atuais. Quem ainda não constava começa do zero: assim ninguém lê a
 * biblioteca de uma família só por dizer o número dela.
 */
export async function saveGroup(db: D1Database, user: Pick<User, "steamId">, group: FamilyGroup) {
  const members = JSON.stringify(group.members.map((item) => [item.steamId, item.joinedAt]));
  await db.batch([
    db
      .prepare(
        `DELETE FROM families WHERE id = ?2 AND NOT EXISTS (
           SELECT 1 FROM family_members WHERE steam_id = ?1 AND family_id = ?2)`,
      )
      .bind(user.steamId, group.id),
    db
      .prepare(
        `INSERT INTO families (id, name, observed_at) VALUES (?1, ?2, ?3)
         ON CONFLICT (id) DO UPDATE
         SET name = excluded.name, observed_at = MAX(observed_at, excluded.observed_at)`,
      )
      .bind(group.id, group.name, group.observedAt),
    db
      .prepare(
        `DELETE FROM family_members WHERE family_id = ?1
         AND steam_id NOT IN (SELECT value ->> 0 FROM json_each(?2))`,
      )
      .bind(group.id, members),
    db
      .prepare(
        `INSERT INTO family_members (steam_id, family_id, joined_at)
         SELECT value ->> 0, ?1, value ->> 1 FROM json_each(?2) WHERE true
         ON CONFLICT (steam_id) DO UPDATE
         SET family_id = excluded.family_id, joined_at = excluded.joined_at
         WHERE family_id <> excluded.family_id OR joined_at IS NOT excluded.joined_at`,
      )
      .bind(group.id, members),
  ]);
}

/** A Steam disse que a pessoa não está em família nenhuma. */
export async function leaveFamily(db: D1Database, user: User) {
  await db.batch([
    db.prepare("DELETE FROM family_members WHERE steam_id = ?").bind(user.steamId),
    db.prepare(
      "DELETE FROM families WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE family_id = id)",
    ),
  ]);
}

/**
 * Troca a biblioteca da família. Jogo bloqueado pode aparecer só para o próprio dono: por isso os
 * donos dele se acumulam, e só quem o informou pode retirá-lo. Devolve false para quem não é membro.
 */
export async function saveApps(db: D1Database, user: User, apps: FamilyApp[]) {
  const rows = JSON.stringify(
    apps.map((app) => [
      app.appId,
      JSON.stringify(app.owners),
      app.excluded,
      app.capsule && `${CAPSULES}${app.appId}/${app.capsule}`,
    ]),
  );
  const member = await db
    .prepare("SELECT 1 FROM family_members WHERE steam_id = ?")
    .bind(user.steamId)
    .first();
  if (!member) return false;
  await db.batch([
    ensureGames(db, names(apps)),
    // Capa conhecida antes de a loja ser consultada. A data zero mantém o jogo na fila dela.
    db
      .prepare(
        `INSERT INTO game_details (app_id, capsule_url, checked_at)
         SELECT value ->> 0, value ->> 3, 0 FROM json_each(?) WHERE value ->> 3 IS NOT NULL
         ON CONFLICT (app_id) DO UPDATE SET capsule_url = excluded.capsule_url
         WHERE capsule_url IS NULL`,
      )
      .bind(rows),
    db
      .prepare(
        `DELETE FROM family_apps WHERE family_id = ${MINE}
         AND app_id NOT IN (SELECT value ->> 0 FROM json_each(?2))
         AND (excluded = 0 OR EXISTS (SELECT 1 FROM json_each(owners) WHERE value = ?1))`,
      )
      .bind(user.steamId, rows),
    db
      .prepare(
        `INSERT INTO family_apps (family_id, app_id, owners, excluded)
         SELECT ${MINE}, value ->> 0, value ->> 1, value ->> 2 FROM json_each(?2) WHERE true
         ON CONFLICT (family_id, app_id) DO UPDATE
         SET excluded = excluded.excluded,
             owners = IIF(excluded.excluded = 0 OR family_apps.excluded = 0, excluded.owners, (
               SELECT json_group_array(value) FROM (
                 SELECT value FROM json_each(family_apps.owners)
                 UNION SELECT value FROM json_each(excluded.owners))))
         WHERE family_apps.excluded <> excluded.excluded OR family_apps.owners <> excluded.owners`,
      )
      .bind(user.steamId, rows),
  ]);
  return true;
}

/** Só da pessoa autenticada. O que a Steam deixa de informar não apaga o que já se sabia. */
export async function savePlaytime(db: D1Database, user: User, items: FamilyPlaytime[]) {
  const rows = JSON.stringify(items.map((item) => [item.appId, item.minutes, item.lastPlayedAt]));
  await db.batch([
    ensureGames(db, names(items)),
    db
      .prepare(
        `INSERT INTO family_playtime (user_id, app_id, minutes, last_played_at)
         SELECT ?1, value ->> 0, value ->> 1, value ->> 2 FROM json_each(?2) WHERE true
         ON CONFLICT (user_id, app_id) DO UPDATE
         SET minutes = COALESCE(excluded.minutes, minutes),
             last_played_at = COALESCE(excluded.last_played_at, last_played_at)
         WHERE COALESCE(excluded.minutes, minutes) IS NOT minutes
            OR COALESCE(excluded.last_played_at, last_played_at) IS NOT last_played_at`,
      )
      .bind(user.id, rows),
  ]);
}

/**
 * A família e a biblioteca coletiva. A lista de jogos já sai do banco como texto JSON: montar
 * centenas de objetos no Worker gastaria o processamento do plano gratuito.
 */
export async function readFamily(db: D1Database, user: User) {
  const [group, members, games] = await db.batch([
    db
      .prepare(
        `SELECT name, observed_at AS observedAt, profiles_at AS profilesAt
         FROM families WHERE id = ${MINE}`,
      )
      .bind(user.steamId),
    db
      .prepare(
        `SELECT m.steam_id AS steamId, COALESCE(m.name, u.name) AS name, m.avatar_url AS avatarUrl,
                m.joined_at AS joinedAt
         FROM family_members m LEFT JOIN users u ON u.steam_id = m.steam_id
         WHERE m.family_id = ${MINE} ORDER BY m.joined_at, m.steam_id`,
      )
      .bind(user.steamId),
    db
      .prepare(
        `SELECT COALESCE(json_group_array(json_object(
                  'appId', a.app_id, 'name', g.name, 'imageUrl', g.image_url,
                  'capsuleUrl', d.capsule_url, 'tags', json(COALESCE(d.tags, '[]')), 'kind', d.kind,
                  'owners', json(a.owners), 'excluded', a.excluded,
                  'minutes', p.minutes, 'lastPlayedAt', p.last_played_at,
                  'favorite', json(IIF(u.favorite = 1, 'true', 'false')), 'status', u.status,
                  'removed', json(IIF(r.app_id IS NULL, 'false', 'true')))), '[]') AS items
         FROM family_apps a JOIN games g ON g.app_id = a.app_id
         LEFT JOIN game_details d ON d.app_id = a.app_id
         LEFT JOIN family_playtime p ON p.user_id = ?2 AND p.app_id = a.app_id
         LEFT JOIN user_games u ON u.user_id = ?2 AND u.app_id = a.app_id
         LEFT JOIN removed_games r ON r.user_id = ?2 AND r.app_id = a.app_id
         WHERE a.family_id = ${MINE}`,
      )
      .bind(user.steamId, user.id),
  ]);
  const family = group?.results[0] as
    { name: string; observedAt: number; profilesAt: number } | undefined;
  if (!family) return null;
  return {
    ...family,
    members: members?.results as {
      steamId: string;
      name: string | null;
      avatarUrl: string | null;
      joinedAt: number | null;
    }[],
    games: (games?.results[0] as { items: string }).items,
  };
}

/** Uma hora: menos que isso não diz se a pessoa gostou. */
const PLAYED = 60;

/**
 * O que os membros com conta no site têm em comum. De cada um saem só os marcadores que ele mais
 * joga, somados, e os jogos da família (ou de quem pergunta) em que passou de uma hora: nunca horas,
 * datas nem sessões. Tudo é somado no banco e já sai como texto JSON.
 */
export async function readGroup(db: D1Database, user: User) {
  const history = `people AS (
      SELECT u.id, m.steam_id FROM family_members m JOIN users u ON u.steam_id = m.steam_id
      WHERE m.family_id = ${MINE}
    ), history AS MATERIALIZED (
      SELECT p.steam_id, t.app_id, d.tags,
             -- Faixas em vez de horas: 800 horas em um jogo não podem decidir pelo grupo.
             CASE WHEN t.minutes < 300 THEN 1 WHEN t.minutes < 1200 THEN 2
                  WHEN t.minutes < 3000 THEN 3 WHEN t.minutes < 9000 THEN 4 ELSE 5 END
               * IIF(u.favorite = 1, 1.5, 1) AS weight,
             u.status IS 'finished' OR COALESCE(
               (u.status IS NULL OR u.status <> 'finished') AND (
                 SELECT MIN(COALESCE(i.value ->> 1, 0)) FROM json_each(r.items) i
                 WHERE i.value ->> 0 IN (SELECT value FROM json_each(d.endings))
               ) > IIF(u.status IS NULL, -1, u.updated_at), 0) AS finished
      FROM (
        SELECT user_id, app_id, MAX(minutes) AS minutes FROM (
          SELECT user_id, app_id, minutes FROM game_totals
          UNION ALL SELECT user_id, app_id, minutes FROM family_playtime
        ) WHERE user_id IN (SELECT id FROM people) GROUP BY user_id, app_id
      ) t JOIN people p ON p.id = t.user_id
      LEFT JOIN game_details d ON d.app_id = t.app_id
      LEFT JOIN user_games u ON u.user_id = t.user_id AND u.app_id = t.app_id
      LEFT JOIN player_progress r ON r.user_id = t.user_id AND r.app_id = t.app_id
      WHERE t.minutes >= ${PLAYED} AND COALESCE(d.kind, 0) = 0 AND u.status IS NOT 'dropped'
        AND NOT EXISTS (
          SELECT 1 FROM removed_games x WHERE x.user_id = t.user_id AND x.app_id = t.app_id)
    )`;
  const [people, games] = await db.batch<{ items: string }>([
    db
      .prepare(
        `WITH ${history}, liked AS (
           SELECT h.steam_id, j.value AS tag, SUM(h.weight / (1 + j.key / 5.0)) AS total
           FROM history h JOIN json_each(h.tags) j WHERE j.key < 12 GROUP BY h.steam_id, j.value
         ), ranked AS (
           SELECT steam_id, tag, ROUND(total / MAX(total) OVER (PARTITION BY steam_id), 3) AS value,
                  ROW_NUMBER() OVER (PARTITION BY steam_id ORDER BY total DESC, tag) AS place
           FROM liked
         )
         SELECT COALESCE(json_group_array(json_object(
                  'steamId', p.steam_id,
                  'games', (SELECT COUNT(*) FROM history h WHERE h.steam_id = p.steam_id),
                  'tags', json((SELECT json_group_array(json_array(tag, value)) FROM ranked r
                                WHERE r.steam_id = p.steam_id AND place <= 40)))), '[]') AS items
         FROM people p`,
      )
      .bind(user.steamId),
    db
      .prepare(
        `WITH ${history}, visible AS (
           SELECT app_id FROM family_apps WHERE family_id = ${MINE}
           UNION SELECT app_id FROM owned_games WHERE user_id = ?2
         ), owners AS (
           SELECT o.app_id, json_group_array(p.steam_id) AS ids, COUNT(*) AS total
           FROM owned_games o JOIN people p ON p.id = o.user_id GROUP BY o.app_id
         ), players AS (
           SELECT app_id, json_group_array(steam_id) AS ids,
                  json_group_array(steam_id) FILTER (WHERE finished) AS finished
           FROM history GROUP BY app_id
         )
         SELECT COALESCE(json_group_array(json_object(
                  'appId', v.app_id, 'name', g.name, 'imageUrl', g.image_url,
                  'tags', json(COALESCE(d.tags, '[]')), 'owners', json(COALESCE(o.ids, '[]')),
                  'players', json(COALESCE(p.ids, '[]')),
                  'finished', json(COALESCE(p.finished, '[]')))), '[]') AS items
         FROM visible v JOIN games g ON g.app_id = v.app_id
         LEFT JOIN game_details d ON d.app_id = v.app_id
         LEFT JOIN owners o ON o.app_id = v.app_id
         LEFT JOIN players p ON p.app_id = v.app_id
         WHERE COALESCE(d.kind, 0) = 0 AND (p.ids IS NOT NULL OR o.total > 1)
           AND EXISTS (SELECT 1 FROM people)`,
      )
      .bind(user.steamId, user.id),
  ]);
  return { people: people?.results[0]?.items ?? "[]", games: games?.results[0]?.items ?? "[]" };
}

/** Membros de famílias sem nome recente. Reserva a vez: dois pedidos juntos não repetem a consulta. */
export async function claimProfiles(db: D1Database, user: User, now: number, wait: number) {
  const claimed = await db
    .prepare(`UPDATE families SET profiles_at = ?2 WHERE id = ${MINE} AND profiles_at <= ?2 - ?3`)
    .bind(user.steamId, now, wait)
    .run();
  if (claimed.meta.changes === 0) return [];
  const { results } = await db
    .prepare(`SELECT steam_id AS steamId FROM family_members WHERE family_id = ${MINE}`)
    .bind(user.steamId)
    .all<{ steamId: string }>();
  return results.map((row) => row.steamId);
}

export async function saveProfiles(db: D1Database, profiles: Profile[]) {
  await db
    .prepare(
      `UPDATE family_members SET name = j.value ->> 1, avatar_url = j.value ->> 2
       FROM json_each(?) j WHERE steam_id = j.value ->> 0`,
    )
    .bind(JSON.stringify(profiles.map((item) => [item.steamId, item.name, item.avatarUrl])))
    .run();
}

/** O jogo está na família da pessoa? */
export async function isFamilyGame(db: D1Database, steamId: string, appId: number) {
  const row = await db
    .prepare(`SELECT 1 FROM family_apps WHERE family_id = ${MINE} AND app_id = ?2`)
    .bind(steamId, appId)
    .first();
  return row !== null;
}
