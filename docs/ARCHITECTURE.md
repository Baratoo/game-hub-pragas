# Arquitetura

## Visão geral

Arquitetura híbrida (D-016 a D-018), em um único repositório: um site para consultar e um **coletor**, programa leve no Windows que lê os registros da Steam. O site está publicado (veja [INFRASTRUCTURE.md](INFRASTRUCTURE.md)).

```text
Steam no PC → Coletor (C#, SQLite local) ─┐
                                          ├→ API no Worker → D1 (banco central)
Navegador → páginas Next.js prontas ──────┤
API e loja da Steam ──────────────────────┘
```

- **Coletor:** recupera sessões antigas, acompanha as novas, guarda em SQLite e envia quando houver internet.
- **API:** um Cloudflare Worker em TypeScript, única porta de entrada para o banco.
- **Site:** Next.js gerado como arquivos estáticos (`output: "export"`), servidos pelo mesmo Worker. Os dados chegam pela API.
- **Cron Trigger:** a cada dez minutos, faz um pouco do que falta: biblioteca de quem está há mais de seis horas sem leitura, conquistas, a conquista do fim da campanha (D-036), capas, listas da aba Loja (D-032), e apaga acessos vencidos (D-029).

## Por que o site é estático

O plano gratuito dá [10 ms de processamento por requisição](https://developers.cloudflare.com/workers/platform/limits/), e a própria Cloudflare estima de 10 a 20 ms para montar páginas no servidor. Arquivos estáticos são gratuitos e ilimitados e não gastam esse tempo. Também dispensam um adaptador entre Next.js e Cloudflare. Testado em 31/12/2026: o build funciona, desde que `cacheComponents` e `partialPrefetching` sejam desligados.

Em troca, não usamos Server Actions nem páginas montadas no servidor. Páginas de detalhe recebem o identificador pela URL (`?id=`).

## Dados e segurança

| Tabela                              | Conteúdo                                                               |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `users`                             | SteamID e nome público                                                 |
| `web_sessions`                      | Resumo (hash) do acesso do navegador e validade                        |
| `devices`                           | Computador pareado, hash do token, último contato e versão do coletor  |
| `login_nonces`                      | Entradas já usadas, para recusar repetição                             |
| `pairing_codes`                     | Códigos temporários de pareamento                                      |
| `games`                             | Número, nome e endereço da capa                                        |
| `user_games`                        | Favorito e estado escolhidos pela pessoa                               |
| `play_sessions`                     | Usuário, jogo, início, fim, origem e se o fim é aproximado             |
| `game_totals`                       | Tempo total e última vez jogado, uma linha por origem (D-022)          |
| `installed_games`, `workshop_items` | Jogos e itens da Oficina instalados, por computador                    |
| `owned_games`, `steam_sync`         | Jogos da conta Steam; última leitura e o resultado dela                |
| `removed_games`                     | Jogos que a pessoa tirou da biblioteca (D-030)                         |
| `player_progress`                   | Conquistas da pessoa e estatísticas, uma linha por jogo                |
| `wishlists`                         | Lista de desejos pública de cada pessoa                                |
| `user_wishes`, `wish_settings`      | Lista de desejos do site e as preferências de cada pessoa              |
| `price_changes`, `wish_alerts`      | Preços que o site já viu, um por mudança; promoções avisadas           |
| `wishlist_games`, `game_news`       | Preços dos desejados e anúncios dos jogos, iguais para todos (cache)   |
| `game_details`, `store_labels`      | Dados públicos da loja e listas da aba Loja, iguais para todos (cache) |
| `families`, `family_members`        | Família Steam e quem participa dela (D-031)                            |
| `family_apps`, `family_playtime`    | Jogos da família com os donos; tempo de quem conectou                  |
| `family_games`, `install_events`    | Uso de licença da família; instalações e desinstalações                |

- **Entrada:** "Entrar com a Steam" (OpenID). O site não recebe senha. Só entram os responsáveis, listados em um segredo, e quem eles liberarem em Configurações (`allowed_people`, D-023).
- **Coletor:** abre o navegador, a pessoa confirma o pareamento e ele recebe um token próprio, revogável no site. No Windows, o token fica cifrado para aquele usuário (DPAPI).
- **Isolamento:** D1 não tem RLS. Toda consulta passa por funções que exigem o usuário autenticado, com testes entre dois usuários.
- **Sem duplicidade:** a combinação usuário, jogo e início é única no banco. Reenviar não cria outra sessão.
- **O que sai do computador:** as sessões (jogo, início, fim e origem) e os dados da biblioteca listados na D-022 e na D-031. Nunca a sessão da Steam, registros brutos, caminhos, linhas de comando ou outras contas da Steam usadas no mesmo PC.

## Como o coletor funciona

```text
collector/src/Steam/     encontra a Steam e lê os arquivos, sem alterá-los
collector/src/Sessions/  transforma os registros em sessões e descobre a conta
collector/src/Library/   jogos instalados, família e Oficina
collector/src/Family/    entrada por QR Code e leitura da Família Steam
collector/src/Sync/      conexão com o site, token cifrado e envio
collector/src/App/       ícone, instalação e início com o Windows
collector/src/Store.cs   banco local (SQLite) em %LOCALAPPDATA%\GameHubPragas
collector/src/Engine.cs  ciclo de 15 segundos: ler, guardar, enviar
```

- **Um só caminho:** histórico e novas sessões vêm do mesmo registro (`gameprocess_log.txt`) e da mesma regra. Por isso a mesma sessão tem sempre o mesmo início e não duplica.
- **Regras:** reaberturas em até 60 segundos se unem; menos de 10 segundos ou mais de 24 horas são descartadas. Se a Steam ou o PC fechar de repente, o fim é marcado como aproximado.
- **Conta:** só com comprovação (D-021). Sessões sem conta ficam no computador e aparecem contadas no menu do ícone.
- **Programas auxiliares**, como papéis de parede, não são enviados: ficam abertos junto de outros jogos e passam muito do tempo oficial da Steam.
- **Biblioteca:** lida a cada 5 minutos, em cerca de 20 ms. Vai em partes completas (instalados, totais, família, movimentações e Oficina por jogo), e só quando mudam. Repetir uma parte não muda nada no site.
- **Família Steam:** opcional (D-031). Lida a cada 6 horas pela API da Steam, com nova tentativa em 30 minutos se falhar. Vai ao site quando muda e, sem mudança, uma vez por dia, para a tela saber que a leitura está em dia.
- **O que não pôde ser lido não é enviado:** disco desconectado ou arquivo sendo gravado mantém o que se sabia, sem virar desinstalação.
- **Falhas:** sessões e biblioteca são lidas em separado; um registro recusado pelo site não trava os outros; o banco local tem cópia diária e é recuperado sozinho se for danificado. O menu do ícone mostra problema, pendências, último envio e versão.
- **Atualização:** de hora em hora procura a versão mais nova no GitHub do projeto. Baixa, confere tamanho, SHA-256 e versão, e abre o arquivo novo, que fecha o antigo e ocupa o lugar dele (D-033). Espera a pessoa parar de jogar.
- **Consumo medido em 31/12/2026:** 13 MB de memória própria, 55 MB contando partes compartilhadas do Windows, e 0,17 s de processador a cada 30 segundos parado.

## Stack

Versões exatas em `package.json` e `pnpm-lock.yaml`.

| Tecnologia          | Versão inicial    | Para que serve                                       |
| ------------------- | ----------------- | ---------------------------------------------------- |
| Node.js / pnpm      | 24.24.0 / 12.31.0 | Executar JavaScript fora do navegador / pacotes      |
| Next.js / React     | 16.5.3 / 19.3.1   | Estrutura da aplicação / construção das telas        |
| TypeScript          | 6.0.3             | JavaScript com tipos; aponta erros antes de executar |
| Tailwind CSS        | 4.3.3             | Estilos escritos junto do componente                 |
| shadcn/ui           | 4.24.1            | Componentes copiados para o projeto                  |
| ESLint / Prettier   | 10.17.0 / 3.10.3  | Apontar problemas / padronizar a formatação          |
| Vitest / Playwright | 5.1.2 / 1.66.1    | Testes de unidades / testes no navegador             |

## Estrutura

```text
.claude/       skills, subagents, hook e permissões compartilhadas
.github/       CI e modelos de Issue e Pull Request
docs/          notebooks: a memória do projeto
src/app/       rotas e layout (App Router)
src/components/      componentes; ui/ vem do shadcn/ui
src/lib/       utilitários
worker/        API da Cloudflare
migrations/    estrutura do banco D1
collector/     coletor Windows em C#
tests/unit/    testes de unidades e do hook
tests/e2e/     testes no navegador
```

`public/` será criada com o primeiro arquivo público: o Git não guarda pastas vazias.

## Onde colocar código novo

Criar cada pasta só quando houver código para ela:

| Responsabilidade | Lugar                  | Regra                                                      |
| ---------------- | ---------------------- | ---------------------------------------------------------- |
| Telas            | `src/app/`             | Só monta a tela; busca dados na API                        |
| Parte do site    | `src/features/<nome>/` | Componentes e regras do assunto juntos                     |
| API              | `worker/`              | Valida a entrada, identifica o usuário e responde em JSON  |
| Banco            | `worker/db/`           | Único lugar com SQL; toda função recebe o usuário          |
| Coletor          | `collector/`           | Leitura dos registros separada da tela, testável sem Steam |

## Next.js neste projeto

- As páginas são geradas no build. Use `"use client"` onde houver dados da API ou interação.
- A documentação da versão instalada está em `node_modules/next/dist/docs/`. Consulte-a antes de escrever código.
- Dados pessoais nunca entram nos arquivos estáticos: eles são públicos.

## Visual

Tema escuro único com as cores do emblema do Pragas Club, definidas em `src/app/globals.css`. Quando usar cada cor, a letra e os blocos prontos estão em [DESIGN.md](DESIGN.md). O emblema e o rato ficam em `public/` e aparecem por `src/components/logo.tsx`; o mesmo rato é o ícone do site e do coletor.

## Infraestrutura gratuita

Publicada em 31/12/2026, sem serviço pago. Recursos, publicação e mudança de conta em [INFRASTRUCTURE.md](INFRASTRUCTURE.md).

| Serviço               | Uso           | Limite gratuito                                                                                                                                          |
| --------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Workers    | Site e API    | 100.000 requisições por dia, 10 ms de processamento em cada; páginas estáticas ilimitadas                                                                |
| Cloudflare D1         | Banco central | [500 MB por banco, 100.000 linhas gravadas por dia](https://developers.cloudflare.com/d1/platform/limits/), retorno a qualquer minuto dos últimos 7 dias |
| Cron Triggers         | Tarefa diária | 5 por conta                                                                                                                                              |
| GitHub Free e Actions | Código e CI   | Gratuitos em repositório público                                                                                                                         |

Mil sessões ocupam bem menos de 1 MB, portanto o limite do banco não preocupa.

**Os dois usam o mesmo site**, em um endereço `*.workers.dev`. **Deploy não é automático:** é feito pela CLI da Cloudflare, com autorização (D-012).
