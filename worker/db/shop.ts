// Listas públicas da loja, em store_labels: um pedaço de lista por linha, em JSON.

export async function readShopPieces(db: D1Database, kinds: string[]) {
  const { results } = await db
    .prepare(
      `SELECT kind, items, checked_at AS checkedAt FROM store_labels
       WHERE kind IN (SELECT value FROM json_each(?)) ORDER BY kind`,
    )
    .bind(JSON.stringify(kinds))
    .all<{ kind: string; items: string; checkedAt: number }>();
  return results;
}

/** Quando cada pedaço foi lido, sem trazer os jogos. */
export async function readShopAges(db: D1Database) {
  const { results } = await db
    .prepare("SELECT kind, checked_at AS checkedAt FROM store_labels WHERE kind GLOB 'shop_*'")
    .all<{ kind: string; checkedAt: number }>();
  return new Map(results.map(({ kind, checkedAt }) => [kind, checkedAt]));
}

export async function saveShopPiece(db: D1Database, kind: string, items: string, now: number) {
  await db
    .prepare(
      `INSERT INTO store_labels (kind, items, checked_at) VALUES (?1, ?2, ?3)
       ON CONFLICT (kind) DO UPDATE SET items = excluded.items, checked_at = excluded.checked_at`,
    )
    .bind(kind, items, now)
    .run();
}
