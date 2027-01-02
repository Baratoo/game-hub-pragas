---
name: prepare-commit
description: Leva uma alteração aprovada do Game Hub Pragas até a main - commit, push, Pull Request, CI e merge, sem confirmação a cada passo. Use quando uma alteração aprovada estiver validada ou quando alguém pedir para salvar, publicar ou integrar o trabalho.
---

# Versionar até a main

A aprovação da alteração já autoriza todos os passos abaixo (D-015). Não peça confirmação em cada um; avise em uma linha o que está fazendo.

1. **Branch.** Se estiver na `main`, crie a branch com `git switch -c feature/GH-000-descricao` (ou `fix/`, `docs/`). As alterações locais vão junto.
2. **Revisar.** Veja `git status --short` e `git diff`. Procure segredos, `.env`, dados pessoais, caminhos de um só computador e sobras de depuração. Alteração que não é desta tarefa fica fora do commit; avise.
3. **Índice.** Confira se `docs/INDEX.md` já traz esta mudança; se não, atualize no mesmo commit.
4. **Validar**, se algo mudou depois da última validação (tabela em `docs/WORKFLOW.md`).
5. **Commit.** Adicione os arquivos pelo nome, sem `git add .`. Mensagem em inglês: `feat(steam): add library page (GH-024)`.
6. **Sincronizar.** `git fetch origin`; se a `main` avançou, `git merge origin/main` e valide de novo. Conflitos: veja abaixo.
7. **Push e Pull Request.** `git push -u origin <branch>` e `gh pr create`, com o modelo de `.github/pull_request_template.md` preenchido em português.
8. **CI.** `gh pr checks --watch`. Se falhar por causa da alteração, corrija, faça outro commit e push. Se a causa for externa ou a segunda correção também falhar, pare e explique.
9. **Merge.** Com o CI verde, `gh pr merge --squash`.
10. **Atualizar.** `git switch main` e `git pull --ff-only`.
11. **Avisar** em linguagem simples: o que entrou, link do Pull Request e resultado do CI.

## Conflitos

- **Simples** (trechos independentes, entradas novas nos notebooks, formatação): preserve os dois lados, valide e siga. Conte o que fez no final.
- **Outros** (os dois mudaram a mesma lógica, ou algo seria descartado): mostre os dois lados, proponha e espere resposta.

## Parar e perguntar

- Dependência nova, arquitetura, infraestrutura, deploy ou migration remota.
- Risco de perder trabalho ou dados: excluir branch, `restore`, `rebase`, `commit --amend`, `stash drop`.
- Mudança além do que foi aprovado.

Nunca use force push, `reset --hard`, push direto na `main`, `--admin` ou outro atalho contra as proteções.
