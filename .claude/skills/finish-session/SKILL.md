---
name: finish-session
description: Encerra uma tarefa ou sessão no Game Hub Pragas. Use quando a implementação terminar ou alguém disser "vamos parar", "terminei" ou "encerrar". Valida, atualiza os notebooks, integra a alteração aprovada na main e resume.
---

# Encerrar sessão

1. **Conferir o escopo.** Rode `git status --short` e `git diff --stat`. Aponte arquivos fora do que foi aprovado.
2. **Validar.** Alterou código ou configuração: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` e `pnpm build`. Alterou o que aparece na tela: também `pnpm test:e2e`, depois do build. Só documentação: `pnpm format:check`. Se algo falhar, mostre a falha; não encerre como concluído.
3. **Atualizar só os notebooks afetados:**
   - `BACKLOG.md`: status da tarefa. "Concluída" exige todos os critérios verificados.
   - `CURRENT_STATE.md`: situação, bloqueios e próximo passo.
   - `SESSION_LOG.md`: uma entrada nova no fim. Não edite as antigas.
   - `INDEX.md`, **sempre**: uma linha em "Atualizações importantes", se a mudança importa para quem vem depois, e a tarefa, decisão ou pasta nova na linha do assunto.
   - `DECISIONS.md`, `RESEARCH.md`, `ARCHITECTURE.md`, `SKILLS.md` e `CHANGELOG.md`: quando houver decisão, descoberta, mudança estrutural, de ferramenta ou visível para quem usa.
4. **Integrar.** Use a skill `prepare-commit` para levar a alteração até a `main`, sem perguntar a cada passo. Trabalho incompleto: faça commit e push da branch, sem merge, e registre onde parou.
5. **Resumir:** o que mudou, resultados reais das validações e do CI, limitações e próxima tarefa.
