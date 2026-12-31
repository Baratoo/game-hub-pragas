# Fluxo de trabalho

O objetivo é facilitar o trabalho a dois, sem burocracia.

## Uma sessão típica

1. Abra o Claude Code na pasta do projeto e diga "vamos começar" (skill `start-session`).
2. Escolha a tarefa e aprove o plano.
3. Trabalhe em uma branch própria, em passos pequenos.
4. Diga "terminei" (skill `finish-session`).
5. Autorize o commit, depois o push e depois o Pull Request, um de cada vez.
6. Com o CI verde, autorize o merge. A revisão do outro colaborador é bem-vinda, mas não obrigatória.

## Autorizações

O Claude pergunta antes de: criar ou alterar repositórios; criar ou trocar branches; `pull`, `commit`, `push`, Pull Request, `merge` e `rebase`; instalar ou atualizar dependências, skills e plugins; alterar infraestrutura; rodar migrations remotas; fazer deploy; excluir arquivos importantes ou dados; qualquer operação destrutiva.

- Cada autorização vale para uma operação. Commit não autoriza push. Push não autoriza merge nem deploy.
- Vale também para subagents, plugins, hooks, scripts e MCP.
- Antes do commit, o Claude mostra: branch atual, resumo, arquivos modificados, resultado dos testes e mensagem sugerida.
- Consultas como `git status`, `git diff`, `git log` e `git fetch` são livres: não mudam seus arquivos.

## Branches e commits

- `main` fica sempre estável e só recebe mudanças por Pull Request com o CI verde. A aprovação do outro colaborador não é exigida (D-013).
- Uma branch por alteração ou sessão: `feature/GH-024-steam-library`, `fix/GH-027-session-duration`, `docs/GH-010-steam-auth`.
- Se os dois trabalharem na mesma tarefa, usem finais diferentes: `feature/GH-024-library-list` e `feature/GH-024-library-filters`.
- Commits em inglês, no padrão Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.

## Trabalho simultâneo

Os dois podem mexer na mesma funcionalidade. As tarefas não têm dono.

**Antes de começar ou de uma alteração relevante:** ver a branch e o estado local, rodar `git fetch`, comparar commits locais e remotos, procurar sobreposição com outras branches e ler os notebooks que mudaram. Se for preciso sincronizar, o Claude recomenda e espera autorização.

**Antes de commit, push ou merge:** verificar o remoto de novo, avaliar incompatibilidades e rodar as validações.

**Para evitar conflitos:** mudanças pequenas, commits frequentes, branches que duram pouco e uma mensagem ao outro quando for mexer em algo grande.

### Resolver conflitos

Conflito é o Git avisando que os dois mudaram o mesmo trecho. Não é erro.

1. Listar os arquivos e trechos envolvidos.
2. Entender o objetivo dos dois lados, lendo commits e PRs.
3. Propor uma resolução que preserve os dois trabalhos.
4. Aplicar somente após autorização, principalmente se algo for descartado ou modificado.
5. Rodar os testes.

Proibido: force push, `reset --hard` e descartar alterações automaticamente. Os hooks bloqueiam os casos comuns.

| Arquivo                  | Cuidado                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `docs/SESSION_LOG.md`    | Só acrescente no fim. Em conflito, mantenha as duas entradas                                |
| `docs/BACKLOG.md`        | Altere só as linhas da sua tarefa. IDs repetidos: renumere a que ainda não entrou na `main` |
| `docs/CURRENT_STATE.md`  | Reescreva o resumo com as duas situações                                                    |
| `pnpm-lock.yaml`         | Não edite à mão. Resolva o `package.json` e rode `pnpm install`, com autorização            |
| `.claude/` e `CLAUDE.md` | Na dúvida, mantenha a regra mais restritiva                                                 |
| `supabase/migrations/`   | Nunca junte nem reordene migrations já aplicadas; crie outra                                |

## Validações

| Mudança                | Rodar                                                                         |
| ---------------------- | ----------------------------------------------------------------------------- |
| Só documentação        | `pnpm format:check`                                                           |
| Código ou configuração | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` |
| Algo visível na tela   | Tudo acima e `pnpm test:e2e`                                                  |

- Regra de negócio nova vem com teste. Correção de defeito vem com um teste que falhava antes.
- Testes usam dados fictícios e não acessam produção nem APIs reais.
- O GitHub Actions repete tudo em cada Pull Request.

## Segurança

- Nunca versionar senhas, tokens, chaves de API, credenciais Steam, Riot, GitHub ou Supabase, `.env` com valores reais ou configurações pessoais sensíveis.
- Valores reais ficam em `.env.local`, preenchidos à mão. Não cole segredos na conversa com o Claude.
- `NEXT_PUBLIC_` torna a variável visível a qualquer visitante.
- **Se um segredo vazar, troque-o imediatamente no serviço de origem.** Apagar do Git não basta.
- Toda tabela com dados pessoais usa RLS. Toda ação do servidor confere quem é o usuário.

## Notebooks

Atualize só o que a tarefa afetou, na mesma branch do código. Decisão importante vai para `DECISIONS.md`; descoberta sobre API vai para `RESEARCH.md`, com fonte.

## Dependências

Versões exatas e `pnpm-lock.yaml` versionado. Antes de propor um pacote: ele é mesmo necessário? É mantido? Qual a licença? Atualizações vão em um Pull Request próprio.
