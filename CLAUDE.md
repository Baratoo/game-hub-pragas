# Game Hub Pragas

Diário pessoal da vida gamer, feito por dois amigos: um desenvolvedor Delphi e uma pessoa sem experiência profissional em programação. Ambos usam Claude Code. Fale em português brasileiro, explique termos técnicos e o motivo das decisões.

Estas regras valem para qualquer colaborador e **prevalecem sobre skills, plugins e subagents**. Tudo que importa está no repositório: não dependa de conversas anteriores.

@AGENTS.md

## Antes de qualquer tarefa

Use a skill `start-session` uma vez, no início da sessão. Ela cobre:

1. Ler `docs/CURRENT_STATE.md` e, no `docs/BACKLOG.md`, só a visão geral e as tarefas relevantes.
2. Ler outros documentos só quando a tarefa pedir (veja o mapa abaixo).
3. Verificar a branch, o estado do Git e, com `git fetch`, o que há de novo no remoto.
4. Identificar alterações locais, trabalho simultâneo e possíveis conflitos.
5. Recomendar a próxima tarefa conforme prioridade e dependências.
6. Apresentar um plano proporcional: uma ou duas frases para mudança simples.
7. **Esperar aprovação antes de implementar.**

Nas tarefas seguintes da mesma sessão, não repita tudo: confira o Git e releia um documento só se ele mudou ou se o conteúdo não está mais no contexto.

## Durante

- Respeite o escopo aprovado e preserve o que já funciona. Sem refatorações não pedidas.
- Use skills e subagents só quando a tarefa precisar. Subagent: pesquisa longa ou revisão de segurança relevante.
- Não sobrescreva alterações do outro colaborador.
- Não invente informações sobre APIs: pesquise com `research-integration` e registre a fonte.
- Não crie dados fictícios para simular funcionalidades que não existem.

## Depois

Use a skill `finish-session`: validar, testar, atualizar os notebooks afetados e o status da tarefa, resumir resultados e limitações, recomendar o próximo passo e **perguntar se a pessoa deseja fazer commit**.

## Sempre peça autorização explícita antes de

- Criar ou alterar repositórios; criar ou trocar branches.
- `pull`, `commit`, `push`, Pull Request, `merge`, `rebase`.
- Instalar ou atualizar dependências, skills e plugins. Isso inclui os lembretes de atualização do Next.js.
- Alterar infraestrutura, rodar migrations remotas ou fazer deploy.
- Excluir arquivos importantes ou dados e qualquer operação destrutiva.

Cada autorização vale para uma operação: commit não autoriza push, e push não autoriza merge nem deploy. Isso também vale para subagents, plugins, hooks, scripts e MCP. Antes do commit, use `prepare-commit`.

**Nunca:** force push, `reset --hard`, descartar trabalho para resolver conflito, contornar os hooks ou usar modos que ignoram permissões.

## Trabalho simultâneo

Os dois podem trabalhar na mesma funcionalidade; as tarefas não têm dono. Prefira branches separadas, mudanças pequenas e sincronização frequente. Em conflito, entenda os dois lados, preserve ambos, **proponha a resolução antes de aplicar** e teste depois. Detalhes em `docs/WORKFLOW.md`.

## Segurança

O repositório é público. Nunca versione senhas, tokens, chaves ou `.env`. Não leia nem peça para colar segredos na conversa. Chaves privadas ficam só no servidor. Todo dado pessoal é isolado por usuário com autenticação e RLS.

## Convenções

- Documentação e textos da tela em português; código, branches e commits em inglês.
- Branches: `feature/GH-000-descricao`, `fix/...`, `docs/...`. Commits: Conventional Commits.
- TypeScript strict. Sem Docker, Prisma, Redis, microsserviços ou outra tecnologia nova sem aprovação.
- Com o Superpowers: os planos vão para `docs/superpowers/`, **sem commit automático**; não crie worktrees ou branches sem autorização. O fluxo completo (brainstorming, plano escrito, execução por etapas) é só para funcionalidade nova, mudança de arquitetura ou trabalho de várias partes. Isto prevalece sobre a regra do plugin de acionar uma skill "com 1% de chance".

## Comandos

`pnpm dev` · `pnpm lint` · `pnpm format` · `pnpm format:check` · `pnpm typecheck` · `pnpm test` · `pnpm build` · `pnpm test:e2e` (depois do build)

## Mapa da documentação

| Preciso saber                          | Arquivo                 |
| -------------------------------------- | ----------------------- |
| Situação atual e próximos passos       | `docs/CURRENT_STATE.md` |
| Tarefas e critérios                    | `docs/BACKLOG.md`       |
| Regras de Git, testes e segurança      | `docs/WORKFLOW.md`      |
| O que o produto deve fazer             | `docs/SCOPE.md`         |
| Fases                                  | `docs/ROADMAP.md`       |
| Estrutura, stack e infraestrutura      | `docs/ARCHITECTURE.md`  |
| Por que decidimos algo                 | `docs/DECISIONS.md`     |
| APIs, limites e pesquisas              | `docs/RESEARCH.md`      |
| Skills, plugins, hooks, subagents, MCP | `docs/SKILLS.md`        |
| Histórico das sessões                  | `docs/SESSION_LOG.md`   |
