# Game Hub Pragas

**Minha vida gamer.** Um diário pessoal do que jogamos, quando, por quanto tempo, o que terminamos e com quem.

> Primeira versão publicada em <https://game-hub-pragas.pragasdev.workers.dev>, só para pessoas convidadas. Veja a [situação atual](docs/CURRENT_STATE.md).

Next.js, React, TypeScript, Tailwind CSS e shadcn/ui. Um coletor para Windows em C# registra as sessões da Steam, e a Cloudflare hospeda o site, a API e o banco.

## Instalar o coletor

Para registrar seus jogos, não é preciso instalar as ferramentas de programação:

1. Baixe o `GameHubColetor.exe` da [versão mais recente](https://github.com/Baratoo/game-hub-pragas/releases/latest) e abra.
2. O programa não tem assinatura digital. Se o Windows avisar, clique em **Mais informações** e em **Executar assim mesmo**.
3. Clique com o botão direito no ícone do rato, perto do relógio, e escolha **Conectar**. Só contas da Steam convidadas entram.
4. Opcional: para ver os jogos da **Família Steam**, abra o mesmo menu, escolha **Conectar a Família Steam** e leia o QR Code com o aplicativo da Steam no celular. Basta uma pessoa da família. A sessão fica só no seu computador e vale cerca de 7 meses.

A partir da versão 0.4.0, o coletor se atualiza sozinho, fora do horário em que você está jogando.

## Começar no Windows

Use o PowerShell ou o terminal do VS Code. Depois de instalar um programa, feche e abra o terminal.

### 1. Instalar as ferramentas

| Ferramenta  | Para que serve                  | Como instalar                                    |
| ----------- | ------------------------------- | ------------------------------------------------ |
| Git         | Guardar versões do código       | `winget install Git.Git`                         |
| GitHub CLI  | Usar o GitHub pelo terminal     | `winget install GitHub.cli`                      |
| VS Code     | Editor                          | `winget install Microsoft.VisualStudioCode`      |
| nvm-windows | Instalar a versão certa do Node | `winget install CoreyButler.NVMforWindows`       |
| Claude Code | Assistente de programação       | Extensão "Claude Code", da Anthropic, no VS Code |

Com o nvm instalado, abra o PowerShell **como administrador**:

```powershell
nvm install 24.24.0
nvm use 24.24.0
npm install -g pnpm@12.31.0
```

Confira: `node -v` deve mostrar `v24.24.0`, e `pnpm -v`, `12.31.0`. O `nvm use` troca o Node do computador inteiro; para voltar, use `nvm use` com a versão anterior.

**Já usa outro Node em outro projeto?** Não rode o `nvm use`: ele pode parar o outro projeto. Peça ao Claude para deixar o Node 24.24.0 e o pnpm em uma pasta separada, usados só aqui.

### 2. Identificar-se

Use a sua própria conta do GitHub:

```powershell
gh auth login
git config --global user.name "Seu nome"
git config --global user.email "seu-email"
```

O e-mail dos commits fica público. Para escondê-lo, use o endereço `noreply` mostrado em GitHub → Settings → Emails.

### 3. Baixar o projeto

Aceite o convite de colaborador e copie o endereço no botão **Code** do repositório:

```powershell
git clone <endereço-do-repositório>
cd game-hub-pragas
pnpm install
```

### 4. Rodar

```powershell
pnpm dev
```

Abra <http://localhost:3000>. Para parar, pressione `Ctrl+C`.

Nenhuma variável de ambiente é necessária por enquanto. Quando for, copie `.env.example` para `.env.local` e preencha. O `.env.local` nunca vai para o Git.

O site busca os dados na API. Para vê-los no `pnpm dev`, deixe `pnpm dev:api` aberto em outro terminal. Na primeira vez, crie o banco local com `pnpm exec wrangler d1 migrations apply DB --local`. Para testar o site como será publicado: `pnpm build` e `pnpm preview`.

Só para mexer no coletor, instale também o .NET 10: `winget install Microsoft.DotNet.SDK.10`.

### 5. Preparar o Claude Code

1. Abra a pasta do projeto no VS Code, entre com a sua conta no Claude Code e confie na pasta quando ele perguntar.
2. Digite `/plugins`, procure **superpowers** e instale para o projeto. É preciso fazer uma vez por computador.
3. Abra uma nova conversa e diga: **"vamos começar"**.

O Claude lerá a documentação, verificará o Git e sugerirá a próxima tarefa. As demais skills já vêm no repositório. Detalhes em [docs/SKILLS.md](docs/SKILLS.md).

## Comandos

| Comando             | O que faz                                   |
| ------------------- | ------------------------------------------- |
| `pnpm dev`          | Abre a aplicação para desenvolvimento       |
| `pnpm lint`         | Procura problemas no código                 |
| `pnpm format`       | Arruma a formatação                         |
| `pnpm format:check` | Confere a formatação sem alterar            |
| `pnpm typecheck`    | Confere os tipos do TypeScript              |
| `pnpm test`         | Roda os testes unitários                    |
| `pnpm build`        | Gera a versão de produção                   |
| `pnpm start`        | Abre a versão gerada pelo build             |
| `pnpm test:e2e`     | Testa no navegador; rode `pnpm build` antes |

Na primeira vez, baixe o navegador dos testes: `pnpm exec playwright install chromium`.

## Trabalhar em dupla

1. Comece com "vamos começar": o Claude verifica o que o outro fez.
2. Peça a alteração em linguagem natural. Os dois podem mexer na mesma funcionalidade.
3. O Claude implementa, testa e leva até a `main` por Pull Request, sem pedir confirmação a cada passo.
4. O merge só acontece com o CI verde. A revisão do outro é bem-vinda, mas opcional.

O Claude ainda pergunta antes de instalar dependências, mudar a arquitetura ou a infraestrutura, fazer deploy ou arriscar perder trabalho. Um push nunca publica o site. Veja [CONTRIBUTING.md](CONTRIBUTING.md) e [docs/WORKFLOW.md](docs/WORKFLOW.md).

## Problemas comuns

| Sintoma                                  | Solução                                                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| `pnpm` ou `node` não é reconhecido       | Feche e abra o terminal e o VS Code; repita `nvm use 24.24.0` como administrador |
| O Claude não encontra `git` ou `gh`      | Feche por completo e abra de novo o aplicativo em que o Claude Code está         |
| "a execução de scripts foi desabilitada" | Use `pnpm.cmd` no lugar de `pnpm`, ou o terminal Git Bash                        |
| "Unsupported engine"                     | O Node ativo não é o 24. Rode `nvm use 24.24.0`                                  |
| Porta 3000 ocupada                       | `pnpm dev --port 3001`                                                           |
| O Claude bloqueia todos os comandos      | O hook precisa do Node. Confira `node -v` e reinicie o VS Code                   |

## Documentação

[Escopo](docs/SCOPE.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Situação atual](docs/CURRENT_STATE.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Decisões](docs/DECISIONS.md) · [Pesquisas](docs/RESEARCH.md) · [Fluxo de trabalho](docs/WORKFLOW.md) · [Skills](docs/SKILLS.md) · [Sessões](docs/SESSION_LOG.md)

Projeto pessoal, sem vínculo com Valve ou Riot Games.
