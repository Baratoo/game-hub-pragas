-- Pessoas liberadas pela página Configurações. Soma-se ao segredo ALLOWED_STEAM_IDS, que continua
-- valendo e define quem administra: assim ninguém consegue trancar os responsáveis para fora.
CREATE TABLE allowed_people (
  steam_id TEXT PRIMARY KEY,
  -- Nome público no momento do cadastro, só para conferência.
  name TEXT,
  added_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;
