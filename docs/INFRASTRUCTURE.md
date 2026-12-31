# Infraestrutura

Tudo o que existe na Cloudflare, como publicar e como mudar de conta. Os motivos estão em [ARCHITECTURE.md](ARCHITECTURE.md) e [DECISIONS.md](DECISIONS.md).

## O que existe

| Recurso       | Nome                                                | Onde está definido                   |
| ------------- | --------------------------------------------------- | ------------------------------------ |
| Worker        | `game-hub-pragas`                                   | `wrangler.jsonc`                     |
| Endereço      | <https://game-hub-pragas.pragas-telas.workers.dev>  | subdomínio da conta e nome do Worker |
| Banco D1      | `game-hub-pragas`, região leste da América do Norte | `wrangler.jsonc` e `migrations/`     |
| Tarefa diária | 09:17 UTC (06:17 em Brasília)                       | `triggers` em `wrangler.jsonc`       |
| Segredo       | `ALLOWED_STEAM_IDS`                                 | só na Cloudflare                     |
| Conta         | Plano gratuito, sem assinatura                      | acesso salvo por `wrangler login`    |

O subdomínio `pragas-telas` já existia na conta e é compartilhado com outro Worker, também chamado `pragas-telas`. **Não faz parte deste projeto: não altere.**

O identificador do banco em `wrangler.jsonc` não é segredo: sem acesso à conta, ele não abre nada.

## Publicar

Exige autorização (D-012). Um push nunca publica.

```powershell
pnpm build
pnpm exec wrangler d1 migrations apply DB --remote   # só quando houver migration nova
pnpm exec wrangler deploy
```

Para voltar à versão anterior: `pnpm exec wrangler rollback`. Isso não desfaz mudanças no banco; para o banco, use o [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), que guarda 7 dias.

## Quem pode entrar

Convidados são liberados no próprio site, em **Configurações** (D-023). O segredo abaixo é só para os responsáveis, que administram essa lista.

`ALLOWED_STEAM_IDS` tem os SteamIDs permitidos, separados por vírgula. O comando abaixo **substitui** a lista inteira, então inclua todos. O valor é digitado no terminal, sem passar pela conversa:

```powershell
pnpm exec wrangler secret put ALLOWED_STEAM_IDS
```

Tirar alguém da lista bloqueia na hora o site e o coletor dessa pessoa.

## Gerar o coletor

```powershell
dotnet publish collector/src -o collector/publish
```

O endereço do site fica gravado no programa (`Site`, em `collector/src/GameHub.Collector.csproj`). O arquivo vai para as versões do GitHub, que o site oferece para baixar.

## Mudar de conta da Cloudflare

1. **Copiar os dados**, ainda na conta atual. O arquivo tem dados pessoais: guarde fora do repositório e apague no fim.

   ```powershell
   pnpm exec wrangler d1 export DB --remote --output "$HOME\gamehub-backup.sql"
   ```

2. **Entrar na conta nova:** `pnpm exec wrangler logout` e `pnpm exec wrangler login`. Confira com `pnpm exec wrangler whoami`.
3. **Criar o banco:** `pnpm exec wrangler d1 create game-hub-pragas --location enam`. Troque o `database_id` em `wrangler.jsonc` pelo novo.
4. **Trazer os dados:** `pnpm exec wrangler d1 execute DB --remote --file "$HOME\gamehub-backup.sql"`. A cópia já traz as tabelas e o controle de migrations: não aplique as migrations antes.
5. **Publicar** com `pnpm build` e `pnpm exec wrangler deploy`, e gravar `ALLOWED_STEAM_IDS`.
6. **Atualizar o endereço**, que muda com a conta: em `collector/src/GameHub.Collector.csproj` e nesta página. Gere o coletor e publique uma versão nova.
7. **Em cada computador:** instalar o coletor novo e escolher "Conectar". O histórico local é reenviado sem duplicar.
8. Depois de conferir, desligar o antigo com `wrangler delete` e `wrangler d1 delete` na conta anterior.

Um domínio próprio evitaria os passos 6 e 7, mas costuma ser pago.

## Limites gratuitos

| Limite                                | Uso medido em 31/12/2026                |
| ------------------------------------- | --------------------------------------- |
| 10 ms de processamento por requisição | até 1 ms nas rotas do site e da entrada |
| 100.000 requisições por dia           | páginas não contam; só chamadas à API   |
| 500 MB por banco                      | menos de 1 MB                           |

Sem assinatura, passar do limite causa erro temporário, não cobrança.
