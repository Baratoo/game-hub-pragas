-- Formas de jogar em grupo que a loja informa (GH-092), para escolher o que a família joga junto.
-- JSON com os números das categorias. NULL: ainda não perguntado; '[]': a loja não informa nenhuma.
ALTER TABLE game_details ADD COLUMN modes TEXT;
