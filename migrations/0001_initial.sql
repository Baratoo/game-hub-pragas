-- Datas em segundos desde 1970 (UTC). Tokens e códigos ficam só como resumo SHA-256.
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  steam_id TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE web_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

-- Respostas da Steam já usadas: impede repetir a mesma entrada.
CREATE TABLE login_nonces (
  nonce TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);

CREATE TABLE devices (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER
);
CREATE INDEX devices_user ON devices (user_id);

CREATE TABLE pairing_codes (
  code_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  challenge TEXT NOT NULL,
  device_name TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE games (
  app_id INTEGER PRIMARY KEY,
  name TEXT,
  image_url TEXT,
  -- Última consulta à loja da Steam; NULL quando ainda falta consultar.
  checked_at INTEGER
);

CREATE TABLE play_sessions (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  started_at INTEGER NOT NULL,
  ended_at INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('history', 'live')),
  -- 1 quando a Steam fechou sem registrar o fim do jogo.
  end_approx INTEGER NOT NULL DEFAULT 0 CHECK (end_approx IN (0, 1)),
  CHECK (ended_at > started_at),
  UNIQUE (user_id, app_id, started_at)
);
CREATE INDEX play_sessions_timeline ON play_sessions (user_id, started_at DESC, id DESC);
