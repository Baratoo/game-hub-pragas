# Game Hub Pragas

Diário pessoal da vida gamer, feito por dois amigos: um desenvolvedor Delphi e uma pessoa sem experiência profissional em programação. Ambos usam Claude Code. Fale em português brasileiro, explique termos técnicos e o motivo das decisões.

Estas regras valem para qualquer colaborador e **prevalecem sobre skills, plugins e subagents**. Tudo que importa está no repositório: não dependa de conversas anteriores.

@AGENTS.md

## Antes de qualquer tarefa

Use a skill `start-session` uma vez, no início da sessão. Ela cobre:

1. Consultar sempre as "Atualizações importantes" de `docs/INDEX.md`. Com pedido definido, achar nele o assunto e ler só o que ele aponta. Sem pedido definido, ler `docs/CURRENT_STATE.md` e a visão geral do `docs/BACKLOG.md`.
2. Não abrir inteiros `BACKLOG.md`, `RESEARCH.md`, `DECISIONS.md` e `SESSION_LOG.md`: são longos.
3. Verificar a branch, o estado do Git e, com `git fetch`, o que há de novo no remoto.
4. Identificar alterações locais, trabalho simultâneo e possíveis conflitos.
5. Recomendar a próxima tarefa conforme prioridade e dependências.
6. Apresentar um plano proporcional: uma ou duas frases para mudança simples.
7. **Ter a alteração aprovada antes de implementar.** Pedido claro e simples já é aprovação: diga o que vai fazer e faça. Se for grande, ambíguo ou tiver mais de um caminho, apresente o plano e espere a resposta.

Nas tarefas seguintes da mesma sessão, não repita tudo: confira o Git e releia um documento só se ele mudou ou se o conteúdo não está mais no contexto.

## Durante

- Respeite o escopo aprovado e preserve o que já funciona. Sem refatorações não pedidas.
- Use skills e subagents só quando a tarefa precisar. Subagent: pesquisa longa ou revisão de segurança relevante.
- Não sobrescreva alterações do outro colaborador.
- Não invente informações sobre APIs: pesquise com `research-integration` e registre a fonte.
- Não crie dados fictícios para simular funcionalidades que não existem.

## Depois

Use a skill `finish-session`: validar, testar, atualizar os notebooks afetados e o status da tarefa, resumir resultados e limitações, levar a alteração até a `main` com `prepare-commit` e recomendar o próximo passo. O `docs/INDEX.md` só é atualizado quando a mudança está na `main` **e** publicada no site.

## Versionamento automático

Alteração aprovada inclui o versionamento até a `main`, **sem confirmação a cada passo**: sincronizar, criar e trocar branches, commit, push da branch, Pull Request, esperar o CI, corrigir falhas da própria alteração, merge com CI verde, atualizar a `main` local e resolver conflitos simples preservando os dois lados. Use `prepare-commit`.

## Peça autorização antes de

- Instalar ou atualizar dependências, skills e plugins. Isso inclui os lembretes de atualização do Next.js.
- Mudar a arquitetura de forma significativa.
- Alterar infraestrutura ou configurações do GitHub, rodar migrations remotas ou fazer deploy. Merge não autoriza deploy.
- Qualquer ação com risco de descartar trabalho ou dados, como excluir branches ou arquivos importantes.

Isso também vale para subagents, plugins, hooks, scripts e MCP.

**Nunca:** force push, `reset --hard`, push direto na `main`, merge sem CI verde, descartar trabalho para resolver conflito, contornar os hooks ou as proteções do GitHub, ou usar modos que ignoram permissões.

## Trabalho simultâneo

Os dois podem trabalhar na mesma funcionalidade; as tarefas não têm dono. Prefira branches separadas, mudanças pequenas e sincronização frequente. Em conflito, entenda os dois lados, preserve ambos, teste depois e, se algo for descartado ou a mesma lógica mudou nos dois lados, **proponha antes de aplicar**. Detalhes em `docs/WORKFLOW.md`.

## Segurança

O repositório é público. Nunca versione senhas, tokens, chaves ou `.env`. Não leia nem peça para colar segredos na conversa. Chaves privadas ficam só no servidor. Todo dado pessoal é isolado por usuário com autenticação e filtro por usuário em toda consulta.

## Convenções

- Documentação e textos da tela em português; código, branches e commits em inglês.
- Branches: `feature/GH-000-descricao`, `fix/...`, `docs/...`. Commits: Conventional Commits.
- TypeScript strict. Sem Docker, Prisma, Redis, microsserviços ou outra tecnologia nova sem aprovação.
- Com o Superpowers: os planos vão para `docs/superpowers/`, sem worktrees; commits, branches e integração seguem `prepare-commit`, não as skills do plugin. O fluxo completo (brainstorming, plano escrito, execução por etapas) é só para funcionalidade nova, mudança de arquitetura ou trabalho de várias partes. Isto prevalece sobre a regra do plugin de acionar uma skill "com 1% de chance".

## Comandos

`pnpm dev` · `pnpm lint` · `pnpm format` · `pnpm format:check` · `pnpm typecheck` · `pnpm test` · `pnpm build` · `pnpm test:e2e` (depois do build) · `pnpm dev:api` · `pnpm preview` · `dotnet test --solution collector/collector.slnx`

## Mapa da documentação

| Preciso saber                          | Arquivo                  |
| -------------------------------------- | ------------------------ |
| Onde está cada assunto                 | `docs/INDEX.md`          |
| Situação atual e próximos passos       | `docs/CURRENT_STATE.md`  |
| Tarefas e critérios                    | `docs/BACKLOG.md`        |
| Regras de Git, testes e segurança      | `docs/WORKFLOW.md`       |
| O que o produto deve fazer             | `docs/SCOPE.md`          |
| Fases                                  | `docs/ROADMAP.md`        |
| Estrutura, stack e infraestrutura      | `docs/ARCHITECTURE.md`   |
| Cores, letra e blocos das telas        | `docs/DESIGN.md`         |
| Cloudflare: publicar e mudar de conta  | `docs/INFRASTRUCTURE.md` |
| Por que decidimos algo                 | `docs/DECISIONS.md`      |
| APIs, limites e pesquisas              | `docs/RESEARCH.md`       |
| Skills, plugins, hooks, subagents, MCP | `docs/SKILLS.md`         |
| Histórico das sessões                  | `docs/SESSION_LOG.md`    |
