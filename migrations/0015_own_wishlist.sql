-- Lista de desejos da própria pessoa no site (GH-100). Só acrescenta: nada muda no que já existe.

-- O que cada pessoa quer comprar. Nome, capa e preço não ficam aqui: vêm de wishlist_games, igual
-- para todos.
CREATE TABLE user_wishes (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  added_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, app_id)
) WITHOUT ROWID;
CREATE INDEX user_wishes_game ON user_wishes (app_id);

-- Sem linha, valem os valores padrão.
CREATE TABLE wish_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  -- 1: o jogo comprado continua na lista, marcado. 0: sai sozinho.
  keep_owned INTEGER NOT NULL DEFAULT 1 CHECK (keep_owned IN (0, 1)),
  -- 1: a família vê estes jogos na aba Família.
  share_family INTEGER NOT NULL DEFAULT 0 CHECK (share_family IN (0, 1))
);

-- Uma linha quando o preço muda, e não a cada leitura. Público e igual para todos: dá o menor preço
-- que o site já viu e o começo de cada promoção.
CREATE TABLE price_changes (
  app_id INTEGER NOT NULL,
  at INTEGER NOT NULL,
  -- Em centavos de real.
  price INTEGER NOT NULL,
  -- Zero quando não havia desconto.
  percent INTEGER NOT NULL,
  PRIMARY KEY (app_id, at)
) WITHOUT ROWID;

-- Um aviso por pessoa a cada promoção nova. Não depende de user_wishes: tirar o jogo da lista ou
-- comprá-lo não apaga o histórico.
CREATE TABLE wish_alerts (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app_id INTEGER NOT NULL REFERENCES games (app_id),
  at INTEGER NOT NULL,
  -- Preço na promoção e antes dela, em centavos de real.
  price INTEGER NOT NULL,
  full_price INTEGER NOT NULL,
  percent INTEGER NOT NULL,
  -- Fim da promoção, quando a loja informa. Também diz se uma oferta é a mesma de antes.
  ends_at INTEGER,
  seen INTEGER NOT NULL DEFAULT 0 CHECK (seen IN (0, 1)),
  PRIMARY KEY (user_id, app_id, at)
) WITHOUT ROWID;
