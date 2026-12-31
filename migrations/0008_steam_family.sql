-- Família Steam, lida pelo coletor com a sessão que a própria pessoa aprovou. Só acrescenta: horas,
-- sessões, conquistas e escolhas pessoais continuam onde estavam. O token nunca chega aqui.
CREATE TABLE families (
  -- Número da Steam, grande demais para o INTEGER do JavaScript.
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  observed_at INTEGER NOT NULL,
  -- Última consulta dos nomes e avatares dos membros.
  profiles_at INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

-- Uma pessoa só participa de uma família por vez. Só quem está aqui enxerga os dados dela.
CREATE TABLE family_members (
  steam_id TEXT PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families (id) ON DELETE CASCADE,
  joined_at INTEGER,
  name TEXT,
  avatar_url TEXT
) WITHOUT ROWID;
CREATE INDEX family_members_family ON family_members (family_id);

CREATE TABLE family_apps (
  family_id TEXT NOT NULL REFERENCES families (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  -- JSON com o SteamID de cada dono: um por cópia.
  owners TEXT NOT NULL,
  -- Motivo que a Steam dá para não compartilhar. Zero: compartilhado.
  excluded INTEGER NOT NULL,
  PRIMARY KEY (family_id, app_id)
) WITHOUT ROWID;

-- Tempo da própria pessoa em cada jogo da família. Nunca somar com game_totals.
CREATE TABLE family_playtime (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  minutes INTEGER,
  last_played_at INTEGER,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;
