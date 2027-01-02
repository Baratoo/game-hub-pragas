-- Lista de desejos pública de cada pessoa (GH-097) e novidades dos jogos (GH-098). Só acrescenta.

CREATE TABLE wishlists (
  user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  attempted_at INTEGER NOT NULL,
  -- JSON com os números dos jogos, na ordem da pessoa. NULL enquanto a Steam não respondeu; '[]'
  -- quando a lista está vazia ou fechada: a Steam não diz qual dos dois.
  items TEXT
);

-- Dados públicos da loja, iguais para todos. Servem de cache.
CREATE TABLE wishlist_games (
  app_id INTEGER PRIMARY KEY,
  -- JSON igual ao das listas da aba Loja. NULL quando não é jogo ou não tem página na loja.
  data TEXT,
  checked_at INTEGER NOT NULL
);

-- Anúncios públicos do estúdio na Steam. JSON: [[título, endereço, data, é atualização], ...]
CREATE TABLE game_news (
  app_id INTEGER PRIMARY KEY,
  items TEXT NOT NULL DEFAULT '[]',
  checked_at INTEGER NOT NULL
);
