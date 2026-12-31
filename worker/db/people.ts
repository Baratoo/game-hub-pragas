// SQL da lista de pessoas liberadas. Só o administrador chega às funções que alteram ou listam.

export async function isInvited(db: D1Database, steamId: string) {
  const row = await db
    .prepare("SELECT 1 AS found FROM allowed_people WHERE steam_id = ?")
    .bind(steamId)
    .first();
  return row !== null;
}

export async function listPeople(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT a.steam_id AS steamId, COALESCE(u.name, a.name) AS name,
              u.id IS NOT NULL AS joined
       FROM allowed_people a LEFT JOIN users u ON u.steam_id = a.steam_id
       ORDER BY a.created_at, a.steam_id`,
    )
    .all<{ steamId: string; name: string | null; joined: number }>();
  return results.map((row) => ({ ...row, joined: row.joined === 1 }));
}

/** Devolve false se a lista já estiver cheia. Repetir a mesma pessoa não muda nada. */
export async function addPerson(
  db: D1Database,
  person: { steamId: string; name: string | null },
  addedBy: number,
  now: number,
  limit: number,
) {
  await db
    .prepare(
      `INSERT INTO allowed_people (steam_id, name, added_by, created_at)
       SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM allowed_people) < ?5
       ON CONFLICT (steam_id) DO UPDATE SET name = COALESCE(excluded.name, name)`,
    )
    .bind(person.steamId, person.name, addedBy, now, limit)
    .run();
  return isInvited(db, person.steamId);
}

export async function removePerson(db: D1Database, steamId: string) {
  const result = await db
    .prepare("DELETE FROM allowed_people WHERE steam_id = ?")
    .bind(steamId)
    .run();
  return result.meta.changes > 0;
}
