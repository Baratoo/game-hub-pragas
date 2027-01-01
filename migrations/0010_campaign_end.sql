-- Conquistas que provam o fim da campanha de cada jogo, iguais para todos: JSON com os nomes
-- internos. Lista vazia: nenhuma conquista do jogo diz isso com clareza. NULL: ainda não lido.
-- Quem terminou não é guardado: sai do cruzamento com player_progress.
ALTER TABLE game_details ADD COLUMN endings TEXT;
ALTER TABLE game_details ADD COLUMN endings_checked_at INTEGER;
