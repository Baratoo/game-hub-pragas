# Supabase

Ainda não há projeto, banco ou migrations. Esta pasta será usada a partir da Fase 2, quando a modelagem for aprovada (veja [docs/BACKLOG.md](../docs/BACKLOG.md)).

Regras para quando começarmos:

- Toda mudança de banco é uma migration versionada em `supabase/migrations/`, criada pela CLI do Supabase.
- Não edite uma migration já compartilhada. Crie outra que corrija.
- Antes de criar uma migration, sincronize com a `main` e veja se o outro colaborador também alterou o banco.
- Toda tabela exposta nasce com Row-Level Security ligada e políticas por dono.
- Aplicar migrations em ambiente remoto exige autorização específica.
- Testes usam dados fictícios, nunca dados reais.
