# Skills, plugins, subagents, hooks e MCP

- **Skill:** instruções que o Claude lê quando o assunto aparece.
- **Plugin:** pacote instalado no Claude Code, que pode trazer skills e hooks.
- **Subagent:** assistente separado, com função e ferramentas limitadas.
- **Hook:** programa que roda automaticamente em certos momentos, como antes de um comando.
- **MCP:** conexão do Claude com serviços externos.

As regras do [CLAUDE.md](../CLAUDE.md) prevalecem sobre tudo que está aqui.

## Skills do projeto

| Skill                  | Quando usar                                     |
| ---------------------- | ----------------------------------------------- |
| `start-session`        | Ao abrir o projeto ou procurar a próxima tarefa |
| `finish-session`       | Ao terminar uma tarefa ou parar                 |
| `prepare-commit`       | Levar a alteração aprovada até a `main`         |
| `research-integration` | Para saber se uma API oferece o que queremos    |

Peça em linguagem natural ou digite `/nome-da-skill`. Skills e subagents consomem tokens: use só quando a tarefa precisar.

## Plugin: Superpowers

- Versão 7.0.2, licença MIT, commit `22f0b463e7a5e579904dd6211a520321035526f7`, de [obra/superpowers](https://github.com/obra/superpowers), pelo marketplace oficial da Anthropic.
- Usado para planejamento, depuração, testes, revisão e verificação. O fluxo completo fica para funcionalidade nova, mudança de arquitetura ou trabalho de várias partes; em mudança simples, não é necessário.
- Tem um hook que, no início da sessão, apenas acrescenta instruções ao contexto.
- Os modelos dele preveem commits, branches e worktrees. Aqui vale a skill `prepare-commit`, sem worktrees.

**Cada pessoa instala uma vez.** O `.claude/settings.json` já o declara, mas não o baixa. No Claude Code do VS Code, digite `/plugins`, procure `superpowers` e instale para o projeto. No terminal: `claude plugin install superpowers@claude-plugins-official --scope project`. Depois, abra uma nova sessão. As versões podem diferir entre os computadores se um atualizar antes do outro; confira em `/plugins`.

## Skills externas copiadas

Lidas antes da cópia em 31/12/2026. Já vêm com o repositório.

| Pasta em `.claude/skills/`    | Origem                                                                                                 | Commit de origem                           | Licença    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ---------- |
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills), `skills/react-best-practices` | `18e8440f8e9eebe072fe1617bf19af957e942a97` | MIT        |
| `web-design-guidelines`       | mesmo repositório                                                                                      | `18e8440f8e9eebe072fe1617bf19af957e942a97` | MIT        |
| `frontend-design`             | [anthropics/skills](https://github.com/anthropics/skills)                                              | `719bc4d770751e89b8937629f83a2f87bcdef070` | Apache 2.0 |
| `shadcn`                      | [shadcn-ui/ui](https://github.com/shadcn-ui/ui)                                                        | `00d00f6a6c64c5854dcfa5be1351d9f00c57383c` | MIT        |
| `emil-design-eng`             | [emilkowalski/skills](https://github.com/emilkowalski/skills)                                          | `3ee2f065beba5b627beba0217d79d17b9c2a8423` | MIT        |

O repositório da Vercel declara a licença MIT no README, sem arquivo próprio.

**Alterações nossas:**

- `shadcn`: removidas a autorização prévia para `npx shadcn@latest` e a execução automática ao carregar. Todos os comandos usam a versão do projeto (`pnpm exec shadcn`) e os que alteram arquivos pedem autorização. A consulta à documentação externa deixou de ser obrigatória em edições simples. Sem avaliações, imagens e configuração de outro agente.
- `vercel-react-best-practices`: sem `REFERENCE.md`, que repete as regras, e sem arquivos de manutenção.

**Cuidados:** a `vercel-react-best-practices` cita bibliotecas que não usamos (SWR, `better-all`, `lru-cache`): são exemplos, não dependências aprovadas. O mesmo vale para a `emil-design-eng`, que cita a biblioteca Motion e outras skills do autor que não copiamos. Em conflito com o [DESIGN.md](DESIGN.md), vale o DESIGN.md.

### Atualizar uma skill copiada

1. Peça ao Claude para comparar o commit registrado com o atual da origem.
2. Leia as diferenças, em especial `allowed-tools`, comandos com `!`, scripts e endereços externos.
3. Autorize, copie, reaplique as alterações nossas e atualize a tabela.
4. Envie em um Pull Request próprio.

### Next.js

A antiga Next.js Best Practices não existe mais como skill. O conteúdo está em `node_modules/next/dist/docs/`, indicado pelo `AGENTS.md`, que o próprio Next mantém.

### Avaliadas e não instaladas

Planning with Files e Grill Me, por sobreposição (D-009).

Skills de design, pesquisadas em 31/12/2026. A `emil-design-eng` foi escolhida e copiada. As outras ficaram de fora:

| Skill                                                                    | Licença    | Avaliação                                                                                         |
| ------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------- |
| [Impeccable](https://github.com/pbakaus/impeccable)                      | Apache 2.0 | Crítica e acabamento de telas prontas. Traz agentes, hook e programa próprio: exige leitura antes |
| [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT        | Catálogo de estilos e paletas. O projeto já tem identidade definida                               |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill)                   | MIT        | Voltada a páginas de divulgação                                                                   |

## Subagents

| Subagent                 | Função                                              | Acesso                      |
| ------------------------ | --------------------------------------------------- | --------------------------- |
| `integration-researcher` | Pesquisar APIs em fontes oficiais                   | Leitura e pesquisa na web   |
| `security-reviewer`      | Revisar autenticação, dados, chaves e configurações | Somente leitura de arquivos |

Revisão de código e testes já são cobertos pelo Superpowers e pelo `/code-review` do Claude Code.

## Hooks e permissões

Em [.claude/settings.json](../.claude/settings.json), compartilhado:

- **Permissões:** liberam consultas, validações e o fluxo Git normal e bloqueiam as proibidas. A lista de perguntas foi retirada em 31/12/2026, a pedido de um dos responsáveis; o que ainda pergunta vem do hook. O modo que ignora permissões está desligado.
- **Hook** [guard-command.mjs](../.claude/hooks/guard-command.mjs): analisa cada comando do Bash e do PowerShell e cada ferramenta MCP. Reconhece variações como `git -C pasta push`, comandos encadeados e subcomandos. As regras ficam em [guard-rules.mjs](../.claude/hooks/guard-rules.mjs), com testes em `tests/unit/guard-command.test.ts`.

| Decisão  | Exemplos                                                                                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Libera   | consultas, `pnpm test`, commit, push da branch, pull, merge, `git switch`, `git stash`, criar e integrar Pull Request                                                                                                                                                           |
| Pergunta | instalações, `playwright install`, `pnpm exec shadcn add`, exclusões, `rebase`, `restore`, `commit --amend`, `merge -X`, `wrangler` na conta da Cloudflare, pacotes do .NET, scripts com nome de publicação ou migration, mover por cima de outro arquivo, MCP que altera dados |
| Bloqueia | force push, push direto na `main`, `gh pr merge --admin`, `reset --hard`, `clean -f`, leitura ou inclusão de `.env` e `.dev.vars`, listar as variáveis do computador, `git checkout` e `npx` (com a alternativa na resposta), modos que ignoram permissões                      |

Um "pergunta" ou "bloqueia" do hook vale mesmo quando a permissão libera o comando ([documentação](https://code.claude.com/docs/en/permissions)). No modo automático, um "pergunta" do hook sempre espera uma pessoa. Por isso, quando existe um caminho seguro equivalente, o hook recusa e indica qual é, e o trabalho segue: `git switch` no lugar de `git checkout`, `pnpm exec` no lugar de `npx` (D-035).

Única exceção entre as ferramentas MCP que alteram algo: `mcp__ccd_turn__update_plan`, interna do Claude Code, que só atualiza o planejamento da conversa. É liberada pelo nome completo.

Se o hook falhar, a ação é bloqueada. Isso exige Node instalado e Claude Code 2.1.295 ou mais recente.

### Limitações

- É proteção contra engano, não contra má intenção. Um script pode executar algo que o hook não enxerga por dentro.
- As variáveis do computador só são protegidas contra a listagem. Um programa ou `$env:NOME` ainda consegue ler uma delas.
- Só vale para o Claude Code. Comandos digitados por você no terminal não passam por ele.
- Ferramentas MCP são classificadas pelo nome. Um nome enganoso pode escapar.
- Ferramentas de edição não passam pelo hook. Mudanças em `.claude/` merecem atenção na revisão.
- Uma configuração pessoal pode desligar hooks. Por isso a `main` também é protegida no GitHub (GH-008).

Para mudar uma regra: ajuste `guard-rules.mjs`, inclua um teste, rode `pnpm test` e registre em [DECISIONS.md](DECISIONS.md) se a política mudar.

Referências: [hooks](https://code.claude.com/docs/en/hooks), [permissões](https://code.claude.com/docs/en/permissions), [subagents](https://code.claude.com/docs/en/sub-agents) e [plugins](https://code.claude.com/docs/en/discover-plugins).

## MCP

Nenhum configurado pelo projeto.

| Serviço | Possível uso                     | Por enquanto              | Se adotarmos                                |
| ------- | -------------------------------- | ------------------------- | ------------------------------------------- |
| GitHub  | Consultar Issues e Pull Requests | GitHub CLI (`gh`) resolve | Só este repositório, com permissões mínimas |

Conexões pessoais da sua conta Claude podem aparecer nas sessões. O projeto não depende delas.
