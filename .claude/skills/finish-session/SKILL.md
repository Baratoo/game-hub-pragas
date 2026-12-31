---
name: finish-session
description: Encerra uma tarefa ou sessão no Game Hub Pragas. Use quando a implementação terminar ou alguém disser "vamos parar", "terminei" ou "encerrar". Valida, atualiza os notebooks e resume. Não faz commit.
---

# Encerrar sessão

1. **Conferir o escopo.** Rode `git status --short` e `git diff --stat`. Aponte arquivos fora do que foi aprovado.
2. **Validar.** Alterou código ou configuração: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` e `pnpm build`. Alterou o que aparece na tela: também `pnpm test:e2e`, depois do build. Só documentação: `pnpm format:check`. Se algo falhar, mostre a falha; não encerre como concluído.
3. **Atualizar só os notebooks afetados:**
   - `BACKLOG.md`: status da tarefa. "Concluída" exige todos os critérios verificados.
   - `CURRENT_STATE.md`: situação, bloqueios e próximo passo.
   - `SESSION_LOG.md`: uma entrada nova no fim. Não edite as antigas.
   - `DECISIONS.md`, `RESEARCH.md`, `ARCHITECTURE.md`, `SKILLS.md` e `CHANGELOG.md`: quando houver decisão, descoberta, mudança estrutural, de ferramenta ou visível para quem usa.
4. **Resumir:** o que mudou, resultados reais das validações, limitações e próxima tarefa.
5. **Perguntar se a pessoa deseja fazer commit.** Se sim, use a skill `prepare-commit`.
