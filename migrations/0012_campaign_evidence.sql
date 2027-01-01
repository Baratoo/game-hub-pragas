-- Quando a pessoa chegou a 100% das conquistas (D-039). Fica guardado: uma DLC com conquistas novas
-- não desfaz o que ela já terminou. Zero quando a Steam não informa a data.
ALTER TABLE player_progress ADD COLUMN completed_at INTEGER;
UPDATE player_progress
SET completed_at = COALESCE((SELECT MAX(value ->> 1) FROM json_each(items)), 0)
WHERE total >= 10 AND unlocked = total;

-- O nome interno da conquista passou a contar: jogos sem final conhecido são lidos de novo. Primeiro
-- (NULL), os que têm alguém com uma conquista de nome parecido; depois (1), os outros. Nada é apagado.
UPDATE game_details
SET endings_checked_at = IIF(app_id IN (
  SELECT p.app_id FROM player_progress p, json_each(p.items) i
  WHERE REPLACE(LOWER(i.value ->> 0), '_', '') LIKE '%finish%game%'
     OR REPLACE(LOWER(i.value ->> 0), '_', '') LIKE '%beat%game%'
     OR REPLACE(LOWER(i.value ->> 0), '_', '') LIKE '%game%complete%'
     OR REPLACE(LOWER(i.value ->> 0), '_', '') LIKE '%complete%game%'
), NULL, 1)
WHERE endings = '[]';
