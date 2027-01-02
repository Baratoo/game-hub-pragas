# Índice por assunto

Ache o assunto, pegue os números e leia **só** essas seções, com os comandos do fim. Não abra um notebook grande inteiro para achar uma coisa.

Este índice só aponta. O que vale é o texto de cada notebook e o código.

## Atualizações importantes

Consulte antes de começar qualquer tarefa. A mais nova fica em cima, uma linha cada, no máximo dez: ao passar disso, tire a mais antiga, que continua no `SESSION_LOG.md`.

Entra o que muda o trabalho de quem vem depois: função nova, regra nova, migration, versão do coletor ou algo esperando publicação. "Na `main`" ainda não é "no ar".

- **02/01/2027, regra:** este índice é consultado no começo e atualizado a cada mudança que entra na `main` ou vai ao ar.
- **01/01/2027, na `main`, falta publicar:** Biblioteca e Início mais rápidos, aviso do coletor parado, uso no celular e telas de erro (GH-095, GH-096, GH-099).
- **01/01/2027, na `main`, falta publicar:** página Desejos e página Família mais curta (GH-100, GH-101). Antes do site, migrations `0014` e `0015`, nessa ordem.
- **01/01/2027, na `main`, falta publicar:** desejos da família e novidades dos jogos (GH-097, GH-098). Usa a migration `0014`.
- **01/01/2027, no ar (0.1.99):** novidades da Loja ficam no lugar ao marcar um jogo (GH-087).
- **01/01/2027, no ar (0.1.97):** correções das conquistas e escolha de quem vai jogar (GH-037, GH-092), com a migration `0013`.

## Assuntos

| Assunto                                 | Tarefas (GH)                                          | Decisões (D)                 | Código                                                                                 |
| --------------------------------------- | ----------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| Início, destaques, novidades            | 057, 062, 084, 087, 095, 098                          | 025, 028                     | `src/features/home/`, `worker/news.ts`                                                 |
| Biblioteca, página e estado do jogo     | 024, 025, 058, 064, 065, 066, 068, 088, 095, 096      | 022, 029, 030                | `src/features/games/`, `worker/library.ts`, `worker/games.ts`                          |
| Conquistas e fim da campanha            | 012, 037, 082, 090, 091                               | 036, 038, 039                | `worker/endings.ts`, `worker/library.ts`                                               |
| Família, jogar juntos, Jogos Bestas     | 015, 050, 067, 083, 092, 097, 101                     | 031, 037, 040                | `src/features/family/`, `worker/family.ts`, `worker/wishlist.ts`                       |
| Loja, rankings, recomendações           | 070, 071, 072, 073, 075, 077, 079, 080, 085           | 032                          | `src/features/shop/`, `worker/shop.ts`                                                 |
| Desejos, preços e promoções             | 097, 100                                              | 040, 042                     | `src/features/wishes/`, `worker/user-wishes.ts`                                        |
| Trailers, capas e imagens               | 013, 054, 062, 069, 075, 078, 079                     | 028                          | `worker/trailers.ts`, `src/components/steam-image.ts`                                  |
| Histórico e sessões                     | 014, 027, 042, 044, 045, 053, 086, 089                | 021                          | `src/features/history/`, `collector/src/Sessions/`                                     |
| Coletor do Windows                      | 016, 038, 041, 043, 048, 049, 050, 051, 074, 076, 096 | 016, 018, 031, 033, 034      | `collector/src/`, `worker/collector.ts`, `worker/local.ts`                             |
| Entrada, pessoas e permissões           | 010, 022, 055, 096                                    | 020, 023, 041                | `worker/auth.ts`, `worker/people.ts`, `src/features/account/`                          |
| Aparência, menu, celular                | 047, 056, 060, 061, 063, 099                          | 024, 027                     | `src/features/shell/`, `src/components/`, [DESIGN.md](DESIGN.md)                       |
| Cloudflare, banco e publicação          | 026, 040, 059                                         | 012, 017, 019, 026           | `worker/index.ts`, `worker/db/`, `migrations/`, [INFRASTRUCTURE.md](INFRASTRUCTURE.md) |
| Git, CI, hook, skills e autorizações    | 003, 004, 005, 006, 007, 008, 009, 036, 081           | 007, 009, 011, 013, 015, 035 | `.claude/`, `.github/`, [SKILLS.md](SKILLS.md)                                         |
| Estatísticas, anotações, retrospectivas | 028, 029, 033, 034                                    |                              | ainda sem código                                                                       |
| Riot                                    | 030, 031, 032                                         |                              | ainda sem código                                                                       |

## Comandos

```bash
# O que está aberto: publicação pendente, bloqueios, próximos passos e tarefas por fazer
grep '^\*\*Pronto' docs/CURRENT_STATE.md
awk '/^## /{p=/Bloqueios|Próximos|atenção/}p' docs/CURRENT_STATE.md
grep -E '^\| GH-.*(Pendente|Em andamento|Bloqueada)' docs/BACKLOG.md

# Tudo sobre uma tarefa: critérios, pesquisa e situação
awk '/^##/{p=/GH-067/}p' docs/BACKLOG.md docs/RESEARCH.md
grep 'GH-067' docs/CURRENT_STATE.md

# Uma decisão
awk '/^## /{p=/D-031/}p' docs/DECISIONS.md

# Assunto que não está na tabela: veja onde aparece antes de abrir
grep -n -i 'palavra' docs/*.md | cut -c1-160
```

Títulos que juntam tarefas, como "GH-082 a GH-085", não mostram os números do meio. Se a busca por número vier vazia, procure pela palavra.
