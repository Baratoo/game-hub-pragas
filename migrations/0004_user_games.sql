-- O que a própria pessoa diz sobre um jogo: favorito e estado. Nada aqui vem da Steam.
CREATE TABLE user_games (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  favorite INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
  -- NULL quando a pessoa ainda não escolheu.
  status TEXT CHECK (status IN ('want', 'playing', 'finished', 'paused', 'dropped')),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;
