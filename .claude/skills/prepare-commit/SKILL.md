---
name: prepare-commit
description: Revisa as alterações e prepara um commit no Game Hub Pragas. Use quando alguém pedir commit, mensagem de commit ou revisão antes de salvar no Git. Sempre espera autorização explícita.
---

# Preparar commit

1. **Verificar a situação:** `git status --short --branch`, `git fetch origin`, `git diff` e `git diff --staged`. Veja o que o outro colaborador publicou e se toca nos mesmos arquivos.
2. **Revisar o conteúdo:** procure segredos, arquivos `.env`, dados pessoais, caminhos de um só computador, sobras de depuração e alterações sem relação com a tarefa. Sugira separar commits quando houver assuntos diferentes.
3. **Conferir as validações.** Se não rodaram depois da última alteração, rode as que se aplicam (veja `finish-session`).
4. **Apresentar:**
   - Branch atual. Se for `main`, recomende uma branch `feature/`, `fix/` ou `docs/`; o commit inicial é a exceção.
   - Resumo das alterações.
   - Arquivos modificados.
   - Resultados dos testes.
   - Mensagem sugerida em inglês, no padrão Conventional Commits: `feat(steam): add library page (GH-024)`.
5. **Perguntar se pode fazer o commit e esperar.**
6. Após o "sim", adicione os arquivos pelo nome (não use `git add .`) e faça o commit.

A autorização vale para este commit. Push, Pull Request, merge e deploy exigem perguntas próprias.
