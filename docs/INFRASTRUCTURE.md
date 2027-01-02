# Infraestrutura

Tudo o que existe na Cloudflare, como publicar e como mudar de conta. Os motivos estão em [ARCHITECTURE.md](ARCHITECTURE.md) e [DECISIONS.md](DECISIONS.md).

## O que existe

| Recurso  | Nome                                                | Onde está definido                   |
| -------- | --------------------------------------------------- | ------------------------------------ |
| Worker   | `game-hub-pragas`                                   | `wrangler.jsonc`                     |
| Endereço | <https://game-hub-pragas.pragasdev.workers.dev>     | subdomínio da conta e nome do Worker |
| Banco D1 | `game-hub-pragas`, região leste da América do Norte | `wrangler.jsonc` e `migrations/`     |
| Tarefa   | a cada 10 minutos                                   | `triggers` em `wrangler.jsonc`       |
| Segredo  | `ALLOWED_STEAM_IDS`                                 | só na Cloudflare                     |
| Segredo  | `STEAM_API_KEY`, opcional                           | só na Cloudflare                     |
| Conta    | Plano gratuito, só deste projeto, sem assinatura    | `account_id` em `wrangler.jsonc`     |

Os identificadores da conta e do banco em `wrangler.jsonc` não são segredo: sem acesso à conta, não abrem nada.

### Conta antiga

Até 31/12/2026 o projeto ficava em outra conta (D-026). Lá restam, até o responsável autorizar a exclusão:

- **Worker `game-hub-pragas`:** só um atalho, sem banco. Leva as páginas ao endereço novo e responde 503 em `/api`, para o coletor antigo guardar a fila sem perder a conexão.
- **Banco `game-hub-pragas`:** cópia parada no momento da troca. Nada grava nele.

O Worker `pragas-telas`, da mesma conta, é de outro projeto: **não altere**.

## Acesso para publicar

Os dois responsáveis usam o **mesmo login** da conta do projeto. A senha é combinada em particular: nunca no repositório nem em conversas com o Claude.

1. Na pasta do projeto, rode `pnpm exec wrangler login` e entre no navegador com a conta do projeto. É uma vez por computador.
2. Para conferir: `pnpm exec wrangler whoami` mostra a mesma conta do `account_id` em `wrangler.jsonc`.

**Antes de publicar, atualize a `main`.** O deploy envia o que está no computador de quem publica: com a pasta desatualizada, um desfaz no site o que o outro publicou.

Esse login controla a conta inteira. Para separar os acessos no futuro, convide cada um em **Manage Account > Members**.

Quem usa mais de uma conta da Cloudflare no computador pode separar os acessos:

```powershell
pnpm exec wrangler auth create gamehub       # entra com a conta do projeto
pnpm exec wrangler auth activate gamehub .   # vale só para esta pasta
```

## Publicar

Exige autorização (D-012). Um push nunca publica.

```powershell
pnpm build
pnpm exec wrangler d1 migrations apply DB --remote   # só quando houver migration nova
pnpm exec wrangler deploy
```

Com a publicação confirmada no site, atualize o [índice](INDEX.md): uma linha nas "Atualizações importantes", com a versão, e as tarefas, decisões e pastas novas na linha do assunto. Atualize também a [situação atual](CURRENT_STATE.md).

Para voltar à versão anterior: `pnpm exec wrangler rollback`. Isso não desfaz mudanças no banco; para o banco, use o [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), que guarda 7 dias.

## Quem pode entrar

Convidados são liberados no próprio site, em **Configurações** (D-023). O segredo abaixo é só para os responsáveis, que administram essa lista.

`ALLOWED_STEAM_IDS` tem os SteamIDs permitidos, separados por vírgula. O comando abaixo **substitui** a lista inteira, então inclua todos. O valor é digitado no terminal, sem passar pela conversa:

```powershell
pnpm exec wrangler secret put ALLOWED_STEAM_IDS
```

Tirar alguém da lista bloqueia na hora o site e o coletor dessa pessoa.

## Chave da Steam

Liga a biblioteca completa (D-029). Sem ela, o site funciona e avisa que falta ligar.

1. Um dos responsáveis entra em <https://steamcommunity.com/dev/apikey> com a conta da Steam e cadastra o domínio `game-hub-pragas.pragasdev.workers.dev`. A Steam pode pedir confirmação no aplicativo do celular.
2. No terminal, na pasta do projeto, digita a chave quando o comando pedir. Ela não aparece na tela nem passa pela conversa:

```powershell
pnpm exec wrangler secret put STEAM_API_KEY
```

**Cada pessoa** precisa deixar públicos os detalhes do jogo: perfil da Steam, Editar perfil, Configurações de privacidade, "Detalhes do jogo". Uma chave serve para todos.

Chave exposta: apague-a na mesma página da Steam, crie outra e repita o passo 2.

## Gerar o coletor

```powershell
dotnet publish collector/src -o collector/publish
```

O endereço do site fica gravado no programa (`Site`, em `collector/src/GameHub.Collector.csproj`). O arquivo vai para as versões do GitHub, que o site oferece para baixar.

**Lançar uma versão instala nos computadores de todos, sem clique** (D-033). Por isso:

1. Peça autorização, com os testes do coletor e o CI verdes.
2. Se o coletor envia algo novo, publique antes a migration e o site.
3. Aumente `Version` em `collector/Directory.Build.props` e gere o arquivo a partir da `main`.
4. Crie a versão com a etiqueta `v` mais o mesmo número (`v0.4.0`) e o arquivo `GameHubColetor.exe`. Etiqueta diferente do programa é recusada.
5. Para desfazer, lance um número maior com o código anterior: o coletor nunca volta para uma versão menor.

Quem pode criar versões no repositório pode instalar programas nos dois computadores. Mantenha a verificação em duas etapas ligada nas contas do GitHub.

## Mudar de conta da Cloudflare

Feito em 31/12/2026, com menos de um minuto entre a pausa e a conferência dos dados. A cópia tem dados pessoais: guarde fora do repositório.

1. **Entrar na conta nova** em um perfil separado, sem sair da atual: `pnpm exec wrangler auth create nova`. Confira qual é a conta antes de criar qualquer coisa. Use `--profile` em todo comando até o fim.
2. **Preparar:** escolher o subdomínio, criar o banco com `wrangler d1 create game-hub-pragas --location enam`, trocar `account_id` e `database_id` em `wrangler.jsonc` e o endereço em `collector/src/GameHub.Collector.csproj`. Guarde uma cópia do `wrangler.jsonc` antigo. Compile e teste tudo antes de pausar.
3. **Pausar o site antigo:** publicar no lugar dele um Worker sem banco e sem tarefa diária que responde **503** em `/api`. Nunca 401: com 401 o coletor apaga a conexão.
4. **Copiar:** `wrangler d1 export DB --remote --output` na conta antiga e `wrangler d1 execute DB --remote --file` na nova. A cópia já traz as tabelas e o controle de migrations: não aplique as migrations antes.
5. **Conferir:** comparar o conteúdo de todas as tabelas nos dois bancos, `PRAGMA foreign_key_check` e `wrangler d1 migrations list DB --remote`.
6. **Publicar** com `ALLOWED_STEAM_IDS` e `STEAM_API_KEY` já gravados: `wrangler deploy --secrets-file <arquivo fora do repositório>`. Apague o arquivo depois.
7. **Trocar a pausa por um atalho** (302) para o endereço novo, mantendo o 503 em `/api`.
8. **Lançar o coletor novo** e instalar em cada computador, por cima do atual. Não precisa conectar de novo, porque a conexão vai junto com o banco. No site, cada pessoa entra com a Steam mais uma vez.
9. Só quando todos os computadores estiverem no coletor novo, e com autorização, excluir o Worker e o banco antigos.

Um domínio próprio evitaria trocar o coletor, mas costuma ser pago.

## Limites gratuitos

| Limite                                | Uso medido em 31/12/2026                |
| ------------------------------------- | --------------------------------------- |
| 10 ms de processamento por requisição | até 1 ms nas rotas do site e da entrada |
| 100.000 requisições por dia           | páginas não contam; só chamadas à API   |
| 500 MB por banco                      | menos de 1 MB                           |

Sem assinatura, passar do limite causa erro temporário, não cobrança.
