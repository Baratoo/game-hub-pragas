-- Jogos que a pessoa tirou da biblioteca por não estarem mais na conta Steam. Sem esta marca, o
-- coletor os traria de volta: a Steam guarda no computador o tempo de todo jogo já aberto.
CREATE TABLE removed_games (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  removed_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;
