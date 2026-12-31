# Como contribuir

Prepare o computador pelo [README](README.md). As regras completas estão em [docs/WORKFLOW.md](docs/WORKFLOW.md).

1. **Sincronize.** Abra o Claude Code e diga "vamos começar".
2. **Escolha** uma tarefa em [docs/BACKLOG.md](docs/BACKLOG.md). Tarefas não têm dono, mas avise o outro se for mexer em algo grande.
3. **Crie uma branch:** `feature/GH-000-descricao`, `fix/GH-000-descricao` ou `docs/GH-000-descricao`.
4. **Faça mudanças pequenas**, com testes para regras novas.
5. **Valide:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` e `pnpm test:e2e`.
6. **Atualize os notebooks** afetados.
7. **Faça o commit** em inglês, no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `feat(library): add playtime sorting (GH-024)`.
8. **Abra um Pull Request** e faça o merge com o CI verde. A revisão do outro é opcional: peça quando a mudança for grande ou você tiver dúvida.

Com o Claude Code, basta pedir a alteração: ele conduz os passos 3 a 8 e só para se houver risco ou uma decisão sua.

Em caso de conflito, não apague o trabalho de ninguém e não use force push. Peça ao Claude: "me ajude a resolver este conflito preservando os dois lados".

O repositório é público: nunca envie senhas, chaves, arquivos `.env` ou dados pessoais. Se acontecer, troque a chave no serviço imediatamente e avise o outro.
