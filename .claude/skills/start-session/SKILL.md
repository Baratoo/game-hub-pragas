---
name: start-session
description: Inicia uma sessão no Game Hub Pragas. Use quando alguém abrir o projeto, disser "vamos começar", perguntar o que fazer agora ou pedir a próxima tarefa. Lê os notebooks, verifica o Git e o trabalho do outro colaborador e recomenda a próxima tarefa.
---

# Iniciar sessão

## 1. Ler o contexto

Uma vez por sessão. Releia só o que mudou no Git ou não está mais no contexto.

- **Sempre:** as "Atualizações importantes" de `docs/INDEX.md`. Se a `origin/main` estiver na frente, leia a versão dela: `git show origin/main:docs/INDEX.md`.
- **Pedido já definido:** `docs/INDEX.md` inteiro, o bloco "O que está aberto" dos comandos dele e as seções que ele aponta para o assunto.
- **Pedido em aberto**, como "o que fazer agora": `docs/CURRENT_STATE.md` inteiro e a tabela "Visão geral" do `docs/BACKLOG.md`. Escolhida a tarefa, leia só a seção dela e, se preciso, das dependências.
- `docs/WORKFLOW.md` e os demais: só a seção necessária, quando surgir a dúvida.

## 2. Verificar o Git

```bash
git status --short --branch
git fetch origin
git log --oneline --left-right HEAD...@{upstream}
git log --oneline HEAD..origin/main
git branch -a --sort=-committerdate
gh pr list --state open
```

- Sem remoto configurado, pule `fetch` e os comandos que dependem dele e avise.
- Se a branch não tiver upstream, compare com `origin/main`.
- Se um comando falhar, diga o que não foi possível verificar.

## 3. Procurar trabalho simultâneo

Os dois colaboradores podem mexer na mesma funcionalidade. Compare os arquivos alterados aqui com os das branches recentes e dos PRs abertos:

```bash
git diff --name-only origin/main...origin/<outra-branch>
```

Havendo sobreposição, diga quais arquivos, o que cada lado parece querer e sugira como integrar: sincronizar antes, dividir em partes menores ou combinar com a outra pessoa. É um aviso, não um impedimento.

Se os notebooks mudaram em `origin/main`, leia a versão nova com `git show origin/main:docs/CURRENT_STATE.md`.

## 4. Recomendar

Apresente em linguagem simples:

1. Branch atual, alterações locais e diferença para o remoto.
2. Possíveis conflitos.
3. O que foi sincronizado. Sem alterações locais e com a `main` atrasada, rode `git pull --ff-only`. Com trabalho em andamento, preserve-o e explique antes de integrar.
4. A próxima tarefa: maior prioridade sem dependência pendente, com o motivo.
5. Um plano proporcional: uma ou duas frases para mudança simples; etapas só quando houver várias partes.

Se a pessoa já pediu algo claro, faça: o pedido é a aprovação, e ela inclui o versionamento (`prepare-commit`). Se foi você quem sugeriu a tarefa, espere a escolha.
