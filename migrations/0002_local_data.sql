-- Dados lidos dos arquivos da Steam no computador. Só acrescenta: nada muda nas tabelas de 0001.

-- Número aleatório criado pelo coletor. Reconectar o mesmo computador substitui o registro antigo.
ALTER TABLE devices ADD COLUMN computer TEXT;

-- Tempo total por jogo, uma linha por origem. A API da Steam grava com source = 'steam_api',
-- sem apagar nem somar ao que veio do computador. As sessões do coletor ficam em play_sessions.
CREATE TABLE game_totals (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  source TEXT NOT NULL CHECK (source IN ('steam_local', 'steam_api')),
  -- NULL quando a origem não informa; nunca significa zero.
  minutes INTEGER CHECK (minutes >= 0),
  last_played_at INTEGER,
  observed_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, app_id, source)
) WITHOUT ROWID;

-- Instalado é um fato do computador, não da conta.
CREATE TABLE installed_games (
  device_id INTEGER NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  size_bytes INTEGER NOT NULL,
  updated_at INTEGER,
  -- De quem é a licença: da própria pessoa, da família ou NULL quando não há comprovação.
  license TEXT CHECK (license IN ('own', 'family')),
  PRIMARY KEY (device_id, app_id)
) WITHOUT ROWID;

-- Itens da Oficina instalados. Não diz se foram usados em alguma sessão.
CREATE TABLE workshop_items (
  device_id INTEGER NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  item_id TEXT NOT NULL,
  updated_at INTEGER,
  -- 1 quando a Steam registra que a própria pessoa assinou o item.
  subscribed INTEGER NOT NULL CHECK (subscribed IN (0, 1)),
  PRIMARY KEY (device_id, app_id, item_id)
) WITHOUT ROWID;

-- Jogos abertos com a licença de outra pessoa da família. O dono não é guardado.
CREATE TABLE family_games (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  first_used_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;

CREATE TABLE install_events (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  kind TEXT NOT NULL CHECK (kind IN ('installed', 'uninstalled')),
  happened_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, happened_at, app_id, kind)
) WITHOUT ROWID;
