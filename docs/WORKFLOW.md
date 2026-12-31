# Fluxo de trabalho

O objetivo é facilitar o trabalho a dois, sem burocracia.

## Uma sessão típica

1. Abra o Claude Code na pasta do projeto e diga "vamos começar" (skill `start-session`).
2. Peça a alteração em linguagem natural. Se for grande, aprove o plano.
3. O Claude implementa, valida e leva até a `main`: branch, commit, push, Pull Request, CI e merge (skill `prepare-commit`).
4. Leia o resumo e teste o resultado.

Para ver antes de integrar, diga "não faça o merge ainda". A revisão do outro colaborador é bem-vinda, mas não obrigatória.

## Autorizações

**Uma aprovação basta.** Aprovar a alteração autoriza todo o versionamento dela: sincronizar, criar e trocar branches, commit, push da branch, Pull Request, corrigir falhas do CI, merge com CI verde e resolver conflitos simples (D-015).

**O Claude ainda pergunta antes de:** instalar ou atualizar dependências, skills e plugins; mudar a arquitetura de forma significativa; alterar infraestrutura ou configurações do GitHub; rodar migrations remotas; fazer deploy; qualquer ação com risco de descartar trabalho ou dados.

**Proibido:** force push, `reset --hard`, push direto na `main`, merge sem CI verde e atalhos contra as proteções.

- Vale também para subagents, plugins, hooks, scripts e MCP.
- Merge não autoriza deploy.

## Branches e commits

- `main` fica sempre estável e só recebe mudanças por Pull Request com o CI verde. A aprovação do outro colaborador não é exigida (D-013).
- Uma branch por alteração ou sessão: `feature/GH-024-steam-library`, `fix/GH-027-session-duration`, `docs/GH-010-steam-auth`.
- Se os dois trabalharem na mesma tarefa, usem finais diferentes: `feature/GH-024-library-list` e `feature/GH-024-library-filters`.
- Depois do merge, o GitHub exclui a branch do Pull Request. A `main` e as branches ainda não integradas ficam. A cópia local continua no computador.
- Commits em inglês, no padrão Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.

## Trabalho simultâneo

Os dois podem mexer na mesma funcionalidade. As tarefas não têm dono.

**Antes de começar ou de uma alteração relevante:** ver a branch e o estado local, rodar `git fetch`, comparar commits locais e remotos, procurar sobreposição com outras branches e ler os notebooks que mudaram. O Claude sincroniza sozinho quando não há risco para o trabalho local.

**Antes de commit, push ou merge:** verificar o remoto de novo, avaliar incompatibilidades e rodar as validações.

**Para evitar conflitos:** mudanças pequenas, commits frequentes, branches que duram pouco e uma mensagem ao outro quando for mexer em algo grande.

### Resolver conflitos

Conflito é o Git avisando que os dois mudaram o mesmo trecho. Não é erro.

1. Listar os arquivos e trechos envolvidos.
2. Entender o objetivo dos dois lados, lendo commits e PRs.
3. Propor uma resolução que preserve os dois trabalhos.
4. Conflito simples, com os dois lados preservados: aplicar e avisar. Se algo for descartado ou os dois mudaram a mesma lógica: esperar autorização.
5. Rodar os testes.

Proibido: force push, `reset --hard` e descartar alterações automaticamente. Os hooks bloqueiam os casos comuns.

| Arquivo                  | Cuidado                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `docs/SESSION_LOG.md`    | Só acrescente no fim. Em conflito, mantenha as duas entradas                                |
| `docs/BACKLOG.md`        | Altere só as linhas da sua tarefa. IDs repetidos: renumere a que ainda não entrou na `main` |
| `docs/CURRENT_STATE.md`  | Reescreva o resumo com as duas situações                                                    |
| `pnpm-lock.yaml`         | Não edite à mão. Resolva o `package.json` e rode `pnpm install`, com autorização            |
| `.claude/` e `CLAUDE.md` | Na dúvida, mantenha a regra mais restritiva                                                 |
| `migrations/`            | Nunca junte nem reordene migrations já aplicadas; crie outra                                |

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

- Nunca versionar senhas, tokens, chaves de API, credenciais Steam, Riot, GitHub ou Cloudflare, `.env` com valores reais ou configurações pessoais sensíveis.
- Valores reais ficam em `.env.local`, preenchidos à mão. Não cole segredos na conversa com o Claude.
- `NEXT_PUBLIC_` torna a variável visível a qualquer visitante.
- **Se um segredo vazar, troque-o imediatamente no serviço de origem.** Apagar do Git não basta.
- Toda rota da API confere quem é o usuário, e toda consulta a dados pessoais filtra por ele, com teste entre dois usuários. O D1 não tem RLS.

## Notebooks

Atualize só o que a tarefa afetou, na mesma branch do código. Decisão importante vai para `DECISIONS.md`; descoberta sobre API vai para `RESEARCH.md`, com fonte.

## Dependências

Versões exatas e `pnpm-lock.yaml` versionado. Antes de propor um pacote: ele é mesmo necessário? É mantido? Qual a licença? Atualizações vão em um Pull Request próprio.
