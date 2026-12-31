-- Aplicativos que a loja não informa mais. Sem isto apareciam como "Jogo 480".
-- Nomes lidos do registro local da Steam e das páginas da comunidade (docs/RESEARCH.md).
INSERT INTO games (app_id, name) VALUES
  (218, 'Source SDK Base 2007'),
  (480, 'Spacewar'),
  (241100, 'Steam Input Configs'),
  (1182480, 'EALink'),
  (315640, 'Dizzel'),
  (369200, 'Ghost in the Shell: Stand Alone Complex - First Assault Online'),
  (560380, 'MapleStory 2'),
  (3065470, 'KLETKA Demo')
ON CONFLICT (app_id) DO UPDATE SET name = excluded.name WHERE name IS NULL;

-- Tipo 6 é programa: fica fora da lista de jogos e continua no filtro "Programas".
INSERT INTO game_details (app_id, kind, checked_at) VALUES
  (218, 6, unixepoch()),
  (480, 6, unixepoch()),
  (241100, 6, unixepoch()),
  (1182480, 6, unixepoch())
ON CONFLICT (app_id) DO UPDATE SET kind = excluded.kind;

-- Jogos encerrados e uma demo: a loja não responde por eles, então não entram na fila de consulta.
INSERT INTO game_details (app_id, checked_at) VALUES
  (315640, unixepoch()),
  (369200, unixepoch()),
  (560380, unixepoch()),
  (3065470, unixepoch())
ON CONFLICT (app_id) DO NOTHING;
