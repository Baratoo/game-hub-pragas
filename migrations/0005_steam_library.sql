-- Biblioteca completa da conta Steam, lida da API oficial. Só acrescenta: o que veio do computador,
-- as sessões e as escolhas da pessoa continuam onde estavam. As horas ficam em game_totals, com
-- source = 'steam_api'.

-- Minutos nas últimas duas semanas. NULL quando a Steam não informa; nunca significa zero.
ALTER TABLE game_totals ADD COLUMN recent_minutes INTEGER CHECK (recent_minutes >= 0);

-- Jogos que a Steam lista na conta da pessoa. Jogo da família ou só do computador não entra aqui.
CREATE TABLE owned_games (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  first_seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;

CREATE TABLE steam_sync (
  user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  attempted_at INTEGER NOT NULL,
  -- Última leitura completa. Uma falha não apaga esta data nem os dados.
  synced_at INTEGER,
  -- Resultado da última tentativa: ok, private, rejected, limited ou unavailable.
  library_state TEXT,
  achievements_state TEXT
);

-- Conquistas da pessoa em cada jogo.
CREATE TABLE player_progress (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  -- Tempo de jogo na consulta: só volta a perguntar quando ele muda.
  minutes_seen INTEGER,
  unlocked INTEGER,
  -- NULL quando a Steam não respondeu; zero quando ela diz que o jogo não tem conquistas.
  total INTEGER,
  -- JSON: [[nome interno, data ou null], ...], só as desbloqueadas.
  items TEXT,
  checked_at INTEGER NOT NULL,
  -- JSON: [[nome, valor], ...], estatísticas que o próprio jogo publica.
  stats TEXT,
  stats_checked_at INTEGER,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;

-- Dados públicos da loja, iguais para todos. Servem de cache.
CREATE TABLE game_details (
  app_id INTEGER PRIMARY KEY REFERENCES games (app_id),
  -- Tipo na loja: 0 é jogo, 6 é programa. NULL quando não há página na loja.
  kind INTEGER,
  capsule_url TEXT,
  -- JSON com os números dos marcadores da loja.
  tags TEXT,
  has_achievements INTEGER CHECK (has_achievements IN (0, 1)),
  checked_at INTEGER NOT NULL,
  -- JSON com o que só a página do jogo mostra, buscado quando alguém a abre.
  page TEXT,
  page_checked_at INTEGER,
  -- JSON: [[nome interno, nome, descrição, ícone, ícone cinza, secreta, % de jogadores], ...]
  achievements TEXT,
  achievements_checked_at INTEGER
);

-- Nomes em português dos marcadores ('tags') e categorias ('categories') da loja.
CREATE TABLE store_labels (
  kind TEXT PRIMARY KEY,
  items TEXT NOT NULL,
  checked_at INTEGER NOT NULL
) WITHOUT ROWID;
