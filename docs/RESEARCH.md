# Pesquisas

Registre pergunta, conclusão, fatos com fonte e data, limitações e o que falta confirmar. Use a skill `research-integration`.

## Infraestrutura gratuita

Consulta em 31/12/2026. Limites mudam: confira a fonte antes de decidir algo que dependa deles.

### GitHub Free

- Repositórios públicos e privados e colaboradores ilimitados; os privados têm menos recursos ([planos](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)).
- Rulesets, que protegem branches, estão disponíveis no Free somente em repositórios públicos ([rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)).
- Actions é gratuito em repositório público com runners padrão. Em privado, consome a cota mensal da conta, expressa em valor: 12 dólares no Free, com Linux padrão a 0,006 dólar por minuto, cerca de 2.000 minutos ([cobrança](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).

### Vercel Hobby

- Uso pessoal e não comercial. Inclui 100 GB de transferência, 1 milhão de requisições, 4 horas de CPU ativa, funções de até 300 segundos e 100 deploys por dia. Não tem recursos de equipe ([Hobby](https://vercel.com/docs/plans/hobby)).
- Ao exceder um limite, em geral é preciso esperar 30 dias.
- Tarefas agendadas: no máximo **uma vez por dia**, em qualquer momento da hora marcada ([cron](https://vercel.com/docs/cron-jobs/usage-and-pricing)). Outra página da Vercel cita 15 minutos para o recurso Schedules: **a verificar** em GH-021.
- Em repositório **privado** conectado, só commits do dono da conta geram deploy ([Git](https://vercel.com/docs/git)). O nosso será público e o deploy será manual.
- `git.deploymentEnabled: false` desliga deploys por Git ([configuração](https://vercel.com/docs/project-configuration/git-configuration)).

### Supabase Free

- 500 MB de banco por projeto, 50.000 usuários ativos por mês, 5 GB de tráfego de saída e 2 projetos ativos ([preços](https://supabase.com/pricing)).
- O projeto é pausado após cerca de uma semana com pouca atividade no banco. Há aviso por e-mail, e a restauração é possível por até 1 ano ([pausa](https://supabase.com/docs/guides/platform/free-project-pausing)).
- **A verificar** antes de provisionar: backups no plano gratuito e como dividir o acesso ao painel entre os dois.

### Cloudflare (31/12/2026)

Escolhida no lugar de Vercel e Supabase (D-017). As seções acima ficam como histórico.

- [Workers gratuito](https://developers.cloudflare.com/workers/platform/limits/): 100.000 requisições por dia, 10 ms de processamento em cada, 5 Cron Triggers. Esperar rede ou banco não conta.
- [Arquivos estáticos](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/): gratuitos e ilimitados.
- [D1 gratuito](https://developers.cloudflare.com/d1/platform/limits/): 500 MB por banco, 100 parâmetros por consulta, retorno a qualquer minuto dos últimos 7 dias. [Cota diária](https://developers.cloudflare.com/d1/platform/pricing/): 5 milhões de linhas lidas e 100.000 gravadas.
- Testado: o build estático do Next.js 16.5.3 funciona sem `cacheComponents` e `partialPrefetching`; com eles, o Next recusa.
- **Conta certa em PC compartilhado:** cruzando os registros de acesso da Steam com as sessões, 40 de 40 jogos conferidos caíram na conta correta.
- **A confirmar:** entrar com a Steam a partir da Cloudflare e processamento real da API (GH-026).

### Conclusão da pesquisa inicial (Vercel e Supabase)

A infraestrutura gratuita atende dois usuários. A maior restrição é a sincronização: uma vez por dia não permite saber o horário exato das sessões. Alternativas consideradas: sincronizar quando o usuário abre o site, agendar pelo banco (`pg_cron`), GitHub Actions agendado ou um serviço local (GH-016).

## Steam

Pesquisa de 31/12/2026 (GH-010 a GH-016). Nenhuma chave nem conta foi usada. Cada fato traz a força da evidência:

- **Oficial:** documentação ou termos da Valve ou do fornecedor citado.
- **Testado:** chamada pública feita por nós, sem chave.
- **Comunidade:** relato ou código de terceiros. Pode mudar ou estar errado; confirmar em GH-037.

### Visão consolidada

| Dado desejado                              | Viável?                           | Tipo (SCOPE.md)                        | Observação                                                           |
| ------------------------------------------ | --------------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| Comprovar a posse da conta Steam           | Sim                               | não se aplica                          | OpenID 2.0, sem senha                                                |
| Biblioteca e jogos nunca jogados           | Sim                               | Histórico recuperável                  | "Nunca jogado" é tempo igual a zero                                  |
| Horas totais por jogo                      | Sim                               | Histórico recuperável                  | Só o acumulado                                                       |
| Jogos das últimas duas semanas             | Sim                               | Histórico recuperável                  | Janela móvel                                                         |
| Data da última vez que jogou               | Provável                          | Histórico recuperável                  | Relatos: só para o dono da chave                                     |
| Data da primeira vez que jogou             | Incerto                           | Histórico recuperável                  | Método não documentado                                               |
| Conquistas com data                        | Provável                          | Histórico recuperável                  | Uma chamada por jogo                                                 |
| Percentual de conclusão                    | Sim                               | Estimativa                             | Desbloqueadas ÷ total                                                |
| Nome, capa, gêneros e categorias           | Sim                               | não se aplica                          | Fontes sem documentação oficial                                      |
| Tempo jogado por dia, semana ou mês        | Daqui em diante; passado em parte | Coleta contínua, Histórico recuperável | A API não informa o passado; o registro local, sim (GH-038)          |
| Início, fim e duração das sessões          | Daqui em diante; passado em parte | Coleta contínua, Histórico recuperável | Registro local da Steam, consulta frequente ou coletor (GH-038)      |
| Amigos na Steam                            | Sim                               | Histórico recuperável                  | Depende da privacidade da lista                                      |
| Jogos em comum e comparações               | Sim, entre nós                    | Estimativa                             | Para outros amigos, depende da privacidade e do consentimento        |
| Com quem jogou em cada sessão              | Não                               | Registro manual                        | Nenhum método encontrado                                             |
| Biblioteca da família Steam                | Não, com segurança                | Registro manual                        | Exigiria a credencial de sessão da conta                             |
| Status, progresso, notas, avaliações, mods | Não vem da API                    | Registro manual                        | Nenhum método encontrado; conquistas podem sugerir o fim da campanha |

**Conclusão:** a Steam entrega bem o estado atual (o que tenho, quanto joguei, o que conquistei), mas **sua API não entrega o histórico de quando joguei**. Pela API, linha do tempo e sessões só existem a partir do dia em que a coleta começar. Os registros locais da Steam recuperam parte do passado ([GH-038](#desktop-e-arquitetura-híbrida-gh-038)).

### Regras de uso da API

Fonte: [termos da Steam Web API](https://steamcommunity.com/dev/apiterms) (Oficial).

- Gratuita, com limite de 100.000 chamadas por dia. A Valve pode alterar ou encerrar o acesso sem aviso.
- A chave é pessoal, confidencial e **não pode ser compartilhada com terceiros**. Exige conta Steam e um domínio associado ([chaves](https://partner.steamgames.com/doc/webapi_overview/auth)).
- O site precisa de política de privacidade, deve informar o que guarda e em qual país.
- Só podemos buscar dados de uma pessoa **a pedido dela**. Isso pesa sobre amigos que não usam o site.
- Não podemos sugerir vínculo com a Valve nem pedir ou guardar a senha da Steam.
- O Acordo de Assinante proíbe [automação](https://store.steampowered.com/subscriber_agreement/) na interação com a Steam. Por isso, ficar na API com chave é o caminho seguro; robôs que navegam no site com a conta da pessoa, não.

### Autenticação (GH-010)

**Pergunta:** como provar que a conta Steam é da pessoa e combinar isso com o Supabase Auth?

**Fatos**

- A Steam autentica sites por **OpenID 2.0**. A pessoa entra na página da Steam, e o site recebe o SteamID, o número único da conta ([documentação](https://partner.steamgames.com/doc/features/auth), [página da API](https://steamcommunity.com/dev)) (Oficial). O endereço `https://steamcommunity.com/openid/` responde como servidor OpenID 2.0 (Testado).
- Não entrega e-mail nem permissão para ler dados privados. Serve só para identificar.
- O Supabase aceita provedores próprios apenas em **OAuth2 ou OIDC**, até 3 no plano gratuito, com e-mail opcional ([provedores próprios](https://supabase.com/docs/guides/auth/custom-oauth-providers)) (Oficial). OpenID 2.0 é um protocolo mais antigo e diferente, então **a Steam não se conecta direto**.

**Alternativas**

| Opção                                                   | Vantagem                                               | Custo ou risco                                                                               |
| ------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| A. Login comum no Supabase e vínculo com a Steam depois | Simples; a conta não depende da Steam; serve para Riot | Dois passos na primeira vez                                                                  |
| B. "Entrar com a Steam" por um tradutor OIDC            | Um clique                                              | Mais um serviço para manter e proteger                                                       |
| C. Nosso servidor valida a Steam e cria a sessão        | Um clique, sem serviço extra                           | Código de autenticação próprio, com chave administrativa. Hipótese: não validada no Supabase |

**Recomendação técnica:** opção A. Adotada na proposta D-020.

**Riscos**

- A resposta da Steam precisa ser confirmada no servidor (`check_authentication`), conferindo endereço de retorno, servidor de origem, formato do SteamID e uso único. O autor de uma biblioteca relata que outra, popular, permitia [forjar o login](https://npmjs.com/package/steam-lightweight-openid) por não conferir o retorno (Comunidade).
- As páginas oficiais divergem no formato do identificador (`http://` e `https://`). Conferir em GH-037.
- Digitar o SteamID sem login não prova posse. Serve no máximo como alternativa provisória.

### Biblioteca e horas (GH-011)

**Fatos**

- `GetOwnedGames` lista os jogos que a conta possui, e `GetRecentlyPlayedGames`, os recentes. Ambos exigem chave e SteamID ([IPlayerService](https://partner.steamgames.com/doc/webapi/IPlayerService)) (Oficial). Sem chave, a resposta é 401 (Testado).
- Uma chamada traz a biblioteca inteira: identificador, nome, minutos totais, minutos em duas semanas e minutos por sistema. Os campos aparecem na [definição extraída do cliente Steam](https://github.com/SteamDatabase/Protobufs/blob/master/webui/service_player.proto) (Comunidade), porque a página oficial não descreve a resposta.
- **Jogos gratuitos** ficam de fora por padrão. Com `include_played_free_games`, entram os que já foram jogados (Oficial).
- Um filtro ligado por padrão (`skip_unvetted_apps`) pode esconder jogos ainda não avaliados pela Steam (Comunidade).
- **Última vez jogado** (`rtime_last_played`): desenvolvedores relatam que só vem quando a chave pertence à própria pessoa consultada ([fórum](https://steamcommunity.com/discussions/forum/7/4361249282371665215/)) (Comunidade).
- **Primeira vez jogado:** o método `ClientGetLastPlayedTimes` tem esse campo, mas não é documentado, e não está provado que aceite uma chave comum ([estudo](https://github.com/kangkang1337/steam-first-played--fetcher/blob/HEAD/docs/API-RESEARCH.md)) (Comunidade).

**Perfil privado**

- "Detalhes do jogo" controla lista de jogos, conquistas, tempo e o aviso de "em jogo". Há ainda uma opção separada para esconder só o tempo total ([anúncio da Valve](https://steamcommunity.com/games/593110/announcements/detail/1667896941884942467)) (Oficial).
- `GetOwnedGames` só responde se esses detalhes forem visíveis para quem consulta (Oficial). Para funcionar com uma chave única, cada um precisa deixar os detalhes do jogo **públicos**.
- O site deve tratar resposta vazia ou sem tempo como "privado ou indisponível", nunca como "zero horas".

**Família:** relatos dizem que jogos emprestados não aparecem em `GetOwnedGames`, mas podem aparecer entre os recentes depois de jogados ([exemplo](https://github.com/MOUGUI01001100/steam-achievement-tracker/pull/22)) (Comunidade).

### Conquistas (GH-012)

- `GetPlayerAchievements` informa as conquistas de uma pessoa em **um jogo por vez**; `GetSchemaForGame` traz nomes e ícones. Ambos exigem chave. `GetGlobalAchievementPercentagesForApp` traz a raridade ([ISteamUserStats](https://partner.steamgames.com/doc/webapi/ISteamUserStats)) (Oficial) e funciona sem chave (Testado).
- **Datas:** a Steam guarda o momento do desbloqueio desde dezembro de 2009; antes disso o valor é zero ([ISteamUserStats do cliente](https://partner.steamgames.com/doc/api/ISteamUserStats)) (Oficial). O campo `unlocktime` na API web é conhecido pela comunidade, mas a página oficial não o descreve.
- **Custo estimado:** biblioteca de 500 jogos = cerca de 500 chamadas na primeira carga, mais até 500 para nomes e ícones, que podem ser guardados e compartilhados. Depois, só os jogos com tempo alterado: poucas chamadas por dia. Longe do limite de 100.000. O cuidado é com a duração: a carga inicial deve ser dividida em partes.
- Existe um método que resume o progresso de vários jogos de uma vez (`GetAchievementsProgress`), não documentado (Comunidade).
- **Limitações:** nem todo jogo tem conquistas, e conquista não prova que a campanha terminou.

### Informações e capas (GH-013)

| Fonte                                                                                 | Entrega                                                              | Situação                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GetOwnedGames`                                                                       | Nome e ícone pequeno                                                 | Oficial                                                                                                                                                                                    |
| [`IStoreService/GetAppList`](https://partner.steamgames.com/doc/webapi/IStoreService) | Lista de aplicativos e data de alteração                             | Oficial, com chave. Não traz gênero nem capa                                                                                                                                               |
| `store.steampowered.com/api/appdetails`                                               | Gêneros e categorias em português, capas, desenvolvedora, lançamento | Não documentado. Testado sem chave: um jogo por chamada; com dois, erro 400. Limite relatado de [cerca de 200 a cada 5 minutos](https://github.com/yilmaz-games/steamworks-api-simplified) |
| `IStoreBrowseService/GetItems`                                                        | Nome, etiquetas e categorias por código e capa vertical, em lote     | Não documentado. Testado sem chave com 34 códigos em uma chamada: todos os que têm página na loja trouxeram capa horizontal válida. Não trouxe gêneros. **Em uso** (GH-054)                |

- **Endereço das capas:** mudou para um formato com código próprio por imagem (Testado). Não dá para montar o endereço só com o número do jogo; é preciso guardar o que a Steam informa. No `GetItems`, o endereço é `https://shared.akamai.steamstatic.com/store_item_assets/` seguido de `asset_url_format`, com o nome do arquivo em `header`.
- **Busca por gênero (GH-057):** `IStoreQueryService/Query`, sem chave e sem documentação oficial. Testado em 31/12/2026: `tagids_must_match` com dois gêneros e `sort: 12` trouxeram jogos conhecidos e parecidos; com três gêneros, quase só desconhecidos. O significado de `sort: 12` (mais procurados) é observação nossa. No `GetItems`, `include_tag_count` traz os gêneros em ordem de importância, `type` 0 é jogo e 6 é programa, e `library_hero` é o banner. **Em uso.**
- **Sinopse, gêneros e trailer (GH-062):** o `GetItems` traz `short_description` em português (alguns jogos só têm em inglês), estúdio, lançamento, avaliações e `trailers.highlights[].microtrailer`, em webm e mp4. O arquivo fica em `https://video.akamai.steamstatic.com/store_trailers/` seguido de `filename`; o `trailer_url_format` da resposta **não** serve para ele (erro 404). Testado em 31/12/2026 sem chave: 11 de 12 jogos tinham trailer, de 1,7 a 3 MB. Os nomes dos gêneros vêm de `IStoreService/GetTagList`, que respondeu sem chave. O endereço do vídeo é observação nossa e pode mudar; sem ele, fica a capa. **Em uso.**
- **Escolha do trailer (GH-078):** `trailers` traz só vídeos, em duas listas: `highlights` (destaques) e `other_trailers`. Em 511 jogos consultados em 31/12/2026, 19 só tinham a segunda, como Far Cry 3 e Skyrim; 16 não tinham vídeo, o que a página da loja confirmou. O primeiro destaque costuma ser de prêmios ou de atualização. Não há campo que diga qual é o oficial: `trailer_category` não tem documentação e vem 0 em boa parte dos vídeos. Por isso a escolha usa o título. Todo vídeo tinha a versão curta (`microtrailer`).
- **Jogos fora da loja:** o `GetItems` não traz capa deles, mas a imagem antiga pode continuar no ar em `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/<número>/header.jpg`. Testado em 31/12/2026 com 15 códigos sem capa: 9 tinham a imagem. Serve só como segunda opção e precisa de uma consulta por jogo. Ainda não usado.
- **Condições de uso:** os termos da API permitem mostrar "Steam Data" ao usuário, mas a propriedade continua da Valve e dos licenciantes. **Não encontramos permissão explícita para capas** obtidas pela loja. A opção mais prudente é exibi-las a partir do endereço da Steam, com link para a loja e aviso de que não há vínculo, sem copiar os arquivos para o nosso servidor ou repositório. Isto é avaliação técnica, não jurídica.
- **Alternativa:** mostrar só o nome e uma arte própria quando a capa faltar.
- Jogos removidos da loja podem não retornar nada. Guardar nome e dados quando forem obtidos.

### Biblioteca completa e página do jogo (GH-064)

Testado em 31/12/2026, sem chave, com jogos públicos:

- **Chave em cabeçalho:** a API lê `x-webapi-key`. Com chave inválida, `GetOwnedGames` responde 401 e `GetPlayerAchievements`, 403 em HTML.
- **`IPlayerService/GetGameAchievements`** (não documentado): nome e descrição em português, ícones, se é secreta e % de jogadores, sem chave. Nos 6 jogos comparados, os nomes internos e as porcentagens bateram com o `GetGlobalAchievementPercentagesForApp`. Substitui `GetSchemaForGame` para conquistas. **Em uso.** Ícones em `https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps/<jogo>/<arquivo>`.
- **`GetItems`** em lote de 50: 128 KB, com capa vertical (`library_capsule`), marcadores e categorias. De 324 jogos, 308 voltaram. Categoria 22 é "Conquistas Steam". Tipos vistos: 0 jogo, 1 demo, 6 programa, 12 teste, 14 jogo encerrado.
- **Nomes em português:** `IStoreService/GetTagList` (446 marcadores) e `IStoreBrowseService/GetStoreCategories` (72 categorias). **Em uso.**
- **DLCs:** só em `appdetails`, um jogo por vez, com `filters=basic`. Com `filters=dlc`, a resposta diz sucesso e **omite a lista**. A API não informa quais DLCs a pessoa tem.
- **Com chave e contas reais (31/12/2026):** `GetOwnedGames` trouxe a biblioteca, as horas e a data da última vez das três contas liberadas, e `GetPlayerAchievements`, as conquistas.
- **"Profile is not public" também vale para um jogo só:** com o perfil aberto, a Steam recusa alguns jogos que não estão na conta, e responde outros. Só dá para concluir que o perfil está fechado quando os jogos da própria conta também são recusados.
- **A categoria 22 da loja não é confiável:** RuneScape: Dragonwilds não a tem, mas a Steam informa 50 conquistas. Não a use para pular jogos.
- **Jogos fora da loja:** 4 de 6 ainda tinham capa em `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/<jogo>/library_600x900.jpg`. **Em uso.**
- **Aplicativos internos:** a loja não informa nome nem tipo de 218, 480, 241100 e 1182480. O registro local da Steam (`appcache/appinfo/`, 31/12/2026) diz: Source SDK Base 2007 (ferramenta), Spacewar, Steam Input Configs e EALink (configuração). O 480 é o [aplicativo de exemplo da Valve](https://partner.steamgames.com/doc/sdk/api/example); jogos de fora da loja podem usar esse número, e o tempo fica registrado nele. Nomes gravados na migration `0006`.
- **D1:** um `UNION` aceita no máximo cinco partes.

### Família Steam pela API interna (GH-067)

**Validado em 31/12/2026 com uma conta real**, com a sessão por QR Code (D-031). Não é documentada: pode mudar sem aviso. Métodos e campos vêm dos [Protobufs do SteamDatabase](https://github.com/SteamDatabase/Protobufs/blob/master/steam/steammessages_familygroups.steamclient.proto).

| Passo                 | Como                                                                     | Resultado medido                                                        |
| --------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Entrar                | `IAuthenticationService/BeginAuthSessionViaQR` e `PollAuthSessionStatus` | Token de renovação válido por 211 dias, com prazo fixo                  |
| Renovar               | `login.steampowered.com/jwt/finalizelogin` e o `settoken` da loja        | Token de acesso de cerca de 24 h, sem a pessoa. Erro chega com HTTP 200 |
| Família e membros     | `IFamilyGroupsService/GetFamilyGroupForUser`                             | Nome da família e SteamID; nome e avatar vêm de `GetPlayerSummaries`    |
| Jogos, donos e cópias | `GetSharedLibraryApps`                                                   | 563 aplicativos: 303 jogos compartilhados, 251 deles de outros membros  |
| Horas e última vez    | `GetSharedLibraryApps`, campos `rt_playtime` e `rt_last_played`          | Iguais às do computador em 100 de 100 jogos. Só da conta que entrou     |

**Motivos de não compartilhar** (`exclude_reason`): 0 compartilhado, 1 distribuidora, 2 licença excluída, 3 gratuito, 4 licença privada, 6 tipo errado, 7 DLC, 8 não lançado, 9 aplicativo pai excluído, 10 a 17 regras do pacote.

**Limitações:**

- Jogo bloqueado de outro membro nem sempre vem na lista. Dois exemplos constam só na conta oficial do dono.
- Não há disponibilidade em tempo real de cada cópia, nem horas dos outros membros.
- Jogos gratuitos não são compartilhados e ficam de fora.
- A comparação visual com a tela da Steam ainda não foi feita.

### Jogos da Família Steam pelos arquivos locais (GH-067)

**Substituído pela API acima.** Fica como registro do que foi testado.

Pergunta: dá para listar o que a família compartilha, inclusive o que nunca foi instalado nem jogado? Testado em 31/12/2026, só leitura, em um computador com duas contas, uma delas em uma família. A conferência usou as bibliotecas que a API oficial informa de três membros.

**Conclusão:** os arquivos locais encontram quase tudo, mas não provam sozinhos de quem é o jogo nem se ele ainda está disponível. Juntos com a API oficial, provam.

| Fonte                                                          | O que traz                                                             | Problema                                                                                                        |
| -------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `userdata/<conta>/config/localconfig.vdf`, bloco `FamilyGroup` | Família e membros, por conta                                           | Não lista jogos. O bloco `SharedAuth` do mesmo arquivo é de autenticação: **nunca ler**                         |
| `appcache/packageinfo.vdf`                                     | Pacotes de licença e seus jogos, inclusive os da família nunca abertos | Mistura todas as contas que já entraram no computador, não diz o dono e guarda pacotes vencidos                 |
| `appcache/appinfo/`                                            | Nome e tipo de cada aplicativo                                         | Formato novo, dividido em 256 arquivos; não indica posse                                                        |
| `appcache/librarycache`                                        | Pastas de capas                                                        | Não prova posse: é o critério do [steam-game-list-exporter](https://github.com/aesxsc/steam-game-list-exporter) |
| `userdata/<conta>/config/librarycache`                         | Conquistas e detalhes vistos por aquela conta                          | Só uma parte dos jogos                                                                                          |
| `userdata/<conta>/config/licensecache`                         | Provavelmente as licenças da conta                                     | Codificado pela Steam. **Não foi decodificado** e não deve ser                                                  |
| `logs/librarysharing_log.txt`                                  | Jogos emprestados abertos e o dono                                     | Só o que foi aberto                                                                                             |
| Loja, categoria 62, "Compartilhamento em família"              | Se o jogo pode ser compartilhado                                       | Não diz quem tem. Alguns gratuitos também têm a marca                                                           |

**Conferência** com dois outros membros, sem contar jogos gratuitos:

- Dos jogos deles com a categoria 62, 218 de 224 (97%) estavam no `packageinfo.vdf`. Parte dos que faltaram já foi gratuita.
- Dos jogos sem a categoria 62, quase todos estavam fora. As exceções (como Hunt: Showdown e Call of Duty) mostram que a categoria também é necessária.
- Jogos exclusivos da outra conta do computador, fora da família, também aparecem no `packageinfo.vdf`.
- O arquivo tinha 54 pacotes de promoções vencidas e 13 inativos.

**APIs internas:** `IFamilyGroupsService` tem [`GetFamilyGroupForUser`, `GetFamilyGroup` e `GetSharedLibraryApps`](https://github.com/SteamDatabase/Protobufs/blob/master/steam/steammessages_familygroups.steamclient.proto); a última devolve donos, motivo de exclusão e data de aquisição. Sem credencial, respondem 401, e não estão na lista pública de APIs. O [Playnite](https://github.com/JosefNemec/PlayniteExtensions/blob/master/source/Libraries/SteamLibrary/Services/FamilyGroupsService.cs) as usa com o token da sessão da pessoa. Descartadas nesta etapa e retomadas depois, com uma sessão própria por QR Code (D-031).

**Falta comprovar:** se os membros que não usam o site têm os detalhes do jogo públicos, e a comparação com a tela da Steam.

### Histórico e sessões (GH-014)

**Fato central:** nenhum método documentado informa sessões ou tempo por dia. A API oferece o total e as duas últimas semanas. Outros projetos chegam ao mesmo ponto e [guardam fotografias diárias](https://github.com/manuelgrabowski/steam-playtime-to-sqlite) (Comunidade).

- Existe um método de sessões recentes, mas pelo nome atende responsáveis consultando a conta de filhos. Não serve para nós.
- O **Steam Replay** tem resumo anual e mensal por um método não documentado ([detalhes](#steam-replay)). Segundo a imprensa, não conta tempo offline.
- **Fora da API**, o próprio computador guarda sessões passadas ([detalhes](#desktop-e-arquitetura-híbrida-gh-038)).

| Forma de coleta                                        | O que revela                                          | Precisão                                                                                                                              |
| ------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Fotografia diária do total                             | Minutos por jogo entre duas fotografias               | Boa para o dia; não dá horário nem número de sessões                                                                                  |
| Fotografia ao abrir o site                             | Minutos desde a última visita                         | Baixa: vários dias viram um bloco só                                                                                                  |
| Consulta frequente de "em jogo" (`GetPlayerSummaries`) | Início e fim aproximados                              | Igual ao intervalo: a cada 5 minutos, erro de até 5 minutos em cada ponta. Exige detalhes públicos e não vê jogo offline ou invisível |
| Serviço local                                          | Início e fim reais, inclusive offline e fora da Steam | Alta, só no computador instalado                                                                                                      |

**Diária na prática:** se a coleta roda às 4h, jogar das 23h às 2h conta inteiro para um dia só. Se falhar um dia, o tempo não se perde, mas dois dias se misturam. Sessões que cruzam a hora da coleta podem ser divididas.

**Agendamento gratuito** (pesquisa anterior à D-017):

- Vercel Hobby: [uma vez por dia](https://vercel.com/docs/cron-jobs/usage-and-pricing) (Oficial).
- Supabase Cron: [até a cada segundo](https://supabase.com/docs/guides/cron), com chamada HTTP (Oficial). O consumo no plano gratuito ainda precisa ser avaliado.
- GitHub Actions: [mínimo de 5 minutos](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), com possíveis atrasos; em repositório público, desliga após 60 dias sem atividade (Oficial).

Para dois usuários, consultar a cada 5 minutos dá 288 chamadas por dia, porque uma chamada aceita até 100 contas.

### Amigos e família (GH-015)

- **Lista de amigos:** `GetFriendList` funciona com chave se a lista for pública; se for privada, responde 401. `GetPlayerSummaries` traz nome e avatar de até 100 contas por chamada ([ISteamUser](https://partner.steamgames.com/doc/webapi/ISteamUser)) (Oficial). A lista traz a data do início da amizade (Comunidade).
- **Jogos em comum e comparações:** cruzamento das bibliotecas. Entre os dois usuários do site é simples. Para outros amigos, exige perfil público e, pelos termos, que a própria pessoa peça.
- **Com quem jogou:** nenhum método encontrado. Dois usuários do site no mesmo jogo e horário permitem uma estimativa, que não prova que jogaram juntos.
- **Família Steam:** há métodos internos (`IFamilyGroupsService`), não documentados, que [exigem o token da sessão da pessoa](https://github.com/salah153/steam-family-library) (Comunidade). Sem ele, a resposta é 401 (Testado). Usamos uma sessão própria, guardada só no computador ([validação](#família-steam-pela-api-interna-gh-067)).
- **Alternativa manual:** marcar jogos como "da família" e registrar amigos em cada sessão ou anotação.

### Serviço local de sessões (GH-016)

Programa no Windows que percebe quando um jogo abre e fecha e envia ao site.

| Abordagem                                | Avaliação                                                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Registro do Windows (`RunningAppID`)     | Simples, só Steam. Há relatos de falha, como [este no Linux](https://github.com/ValveSoftware/steam-for-linux/issues/9672) (Comunidade)     |
| Processos comparados às pastas dos jogos | Mais confiável e vale para jogos fora da Steam. É a base de projetos como o [gamewatch](https://github.com/drone540/gamewatch) (Comunidade) |
| Playnite, com extensão de atividade      | Já existe, sem desenvolver. Mas o jogo precisa ser aberto por ele ([FAQ](https://api.playnite.link/docs/manual/library/games/faq.html))     |

- **Anti-cheat:** ler memória, injetar código ou desenhar sobre o jogo é o que gera problema. A Riot afirma que ferramentas externas que leem memória [deixam de funcionar com o Vanguard](https://www.riotgames.com/en/DevRel/vanguard-faq) (Oficial). Observar apenas nomes de processos tem risco aparentemente baixo, mas **não encontramos garantia oficial** de nenhum anti-cheat.
- **Privacidade:** a lista de processos revela tudo o que está aberto. O programa deve reconhecer só jogos, enviar apenas jogo, início e fim, permitir pausa e nunca enviar títulos de janela.
- **Delphi** é adequado: a tarefa usa recursos comuns do Windows. Custos extras: instalação, atualização, autenticação com o site e avisos do Windows para programa sem assinatura.

### Ainda não confirmado (GH-037)

Os itens 1 e 3 foram respondidos com a chave real em 31/12/2026 ([registro](#biblioteca-completa-e-página-do-jogo-gh-064)), e o 4, pela [API da família](#família-steam-pela-api-interna-gh-067). Os outros exigem a chave real e autorização para o teste:

1. Campos realmente devolvidos por `GetOwnedGames` para o dono da chave e para o outro usuário, em especial a última vez jogado.
2. Se `ClientGetLastPlayedTimes` aceita chave comum e informa a primeira vez jogado. Sem chave, responde vazio. O Replay já informa a primeira vez.
3. Datas em `GetPlayerAchievements` e a resposta para perfil privado e jogo sem conquistas.
4. Jogos da família: a definição do cliente tem a opção `include_family_licenses`, mas relatos dizem que nenhum parâmetro os inclui.
5. Quanto tempo a Steam leva para atualizar o total depois da partida e como trata o tempo offline.
6. O domínio exigido no cadastro da chave antes de termos site e se contas limitadas podem criá-la.
7. O que `GetUserYearInReview` devolve para um Replay público e para um privado. Respondido em 01/01/2027 ([registro](#steam-replay)).

### Decisões para tomarmos juntos

Lista em [DECISIONS.md](DECISIONS.md#em-aberto).

## Desktop e arquitetura híbrida (GH-038)

Pesquisa de 31/12/2026. Examinamos os arquivos da Steam em **um** computador com Windows 10, somente leitura e sem abrir arquivos de credenciais. Aqui só há formatos e proporções, sem nomes de jogos, contas ou horas. Além das marcas da seção anterior, usamos **Local**: visto nesse computador. Outro computador pode ter registros mais curtos.

### Conclusão

- **Sessões passadas são recuperáveis em parte.** A API não as informa, mas a Steam guarda no computador um registro com início e fim. No computador examinado, ele cobre cerca de 23 meses.
- **Não é preciso um programa para aproveitar isso.** O site pode ler esse arquivo quando a pessoa o enviar, processando no próprio navegador.
- **Recomendação técnica:** manter a web como base e começar pela importação do arquivo. Um coletor em segundo plano vem depois, opcional, se a importação manual cansar.

### O que cada arquivo da Steam oferece

| Fonte local                               | O que contém                                                      | Situação                                                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logs/gameprocess_log.txt`                | Início e fim de cada processo de jogo, com data e hora            | Comprovado (Local). **Melhor fonte de sessões**                                                                                                   |
| `logs/content_log.txt`                    | Mudança para "App Running" e volta                                | Comprovado (Local). Serve de conferência; cobriu um período menor                                                                                 |
| `logs/streaming_log.txt`                  | Processos por jogo                                                | Comprovado (Local), cerca de 6 meses. Há relato de que [é apagado em atualizações](https://github.com/lol443345/SteamSessionTracker) (Comunidade) |
| `logs/librarysharing_log.txt`             | Jogos abertos pela família, com data                              | Comprovado (Local)                                                                                                                                |
| `userdata/<conta>/config/localconfig.vdf` | Tempo total e última vez jogado, inclusive de jogos desinstalados | Comprovado (Local). O arquivo tem outros dados pessoais: ler só o bloco de jogos                                                                  |
| `steamapps/appmanifest_*.acf`             | Jogos instalados, pasta, última vez jogado e dono da licença      | Comprovado (Local)                                                                                                                                |
| `steamapps/workshop/appworkshop_*.acf`    | Itens da Oficina instalados, tamanho e datas                      | Comprovado (Local)                                                                                                                                |
| `appcache/stats/UserGameStats_*`          | Datas de conquistas, em formato binário                           | Comprovado em parte (Local): só alguns jogos trazem datas                                                                                         |
| Registro do Windows, `RunningAppID`       | Jogo aberto agora                                                 | O valor existe (Local). A mudança ao abrir um jogo não foi observada                                                                              |

Nenhum desses formatos é documentado pela Valve. Podem mudar sem aviso.

### Sessões anteriores: quanto dá para confiar

Reconstruímos as sessões pelo `gameprocess_log.txt` e comparamos com outras fontes (Local):

- **Tempo total:** em 26 de 40 jogos, a soma das sessões ficou a até 5% do tempo oficial; juntos, a diferença foi menor que 1%. Na maioria dos demais, o registro mostra menos que o oficial, o que é esperado quando parte do tempo é anterior a ele ou de outro computador.
- **Última vez jogado:** em 38 de 40 jogos, a data oficial coincide com o **fim** da última sessão, com margem de 5 minutos.
- **Segunda fonte:** fora um programa auxiliar, quase todas as sessões do período comum aparecem também no `content_log.txt`, com diferença mediana de 0 segundo.

**Cuidados**

- **Cobertura incerta.** Outro projeto encontrou [semanas a poucos meses](https://github.com/daredoole/GameLedger/pull/49), porque a Steam corta o arquivo quando cresce (Comunidade). O que for cortado se perde.
- **Programas auxiliares** aparecem como se fossem jogos. Um deles somou cem vezes o tempo oficial. É preciso descartar o que sempre roda junto com outro jogo ou destoa do tempo oficial.
- **O registro não diz qual conta jogou.** Em computador compartilhado, as sessões se misturam.
- O horário é o do computador, sem fuso. Sessões que cruzam a meia-noite precisam ser divididas por dia.
- Se a Steam fecha no meio do jogo, o fim é aproximado.
- Tempo com o jogo aberto não é tempo jogando de fato. O número oficial tem a mesma limitação.

### Detecção de início e fim

| Forma                                      | Vantagem                                                                                                                              | Limitação                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Acompanhar o `gameprocess_log.txt`         | Mesma lógica da importação; recupera o que perdeu se o programa estava fechado                                                        | Só Steam; formato pode mudar                         |
| Vigiar o registro do Windows               | O Windows [avisa quando muda](https://learn.microsoft.com/en-us/windows/win32/api/winreg/nf-winreg-regnotifychangekeyvalue) (Oficial) | Só Steam; um jogo por vez; há relatos de falha       |
| Comparar processos com as pastas dos jogos | Vale para jogos fora da Steam                                                                                                         | Exige manter uma lista; mais sensível em privacidade |

Combinação sugerida: o registro da Steam como fonte principal e processos só para jogos de fora. **Hipótese:** não testamos detecção ao vivo, pois não havia jogo aberto.

### Jogos instalados e mods

- **Instalados:** comprovado, em todas as pastas de biblioteca.
- **Mods da Oficina:** comprovado quais itens estão **instalados**, não quais foram usados em cada sessão. O arquivo traz só códigos; os nomes podem vir de `GetPublishedFileDetails`, listado [entre os métodos públicos](https://api.steampowered.com/ISteamWebAPIUtil/GetSupportedAPIList/v1/) sem chave (não testado).
- **Mods de fora**, como Nexus ou cópia manual: sem solução geral. Registro manual.

### Multiplayer entre amigos

- **Não encontramos** nos registros examinados quem estava na partida.
- A Steam conhece as pessoas com quem se jogou, mas a função [`GetCoplayFriend`](https://partner.steamgames.com/doc/api/ISteamFriends) pertence ao kit usado dentro dos jogos (Oficial). Não é uma opção para nós.
- **Estimativa possível:** se os dois têm sessões do mesmo jogo ao mesmo tempo, o site sugere "vocês jogaram juntos?" e a pessoa confirma. Com horários reais dos dois lados, a sugestão fica boa, mas não é prova.

### Steam Replay

Corrige a pesquisa anterior, que não tinha encontrado uma API.

- Existe `ISaleFeatureService/GetUserYearInReview`, não documentado. A [definição](https://github.com/SteamDatabase/Protobufs/blob/master/webui/service_salefeature.proto) prevê tempo e número de sessões por jogo, resumo **por mês**, sequência de dias e **primeira vez jogado** (Comunidade).
- Um projeto que o usa relata dados desde 2022, leitura sem chave apenas de Replays **públicos** e tempo exato só dos dez jogos mais jogados ([steam-pokale](https://github.com/denssle/steam-pokale)) (Comunidade).
- Não informa horários. Serve para preencher os anos anteriores ao registro local, por mês.
- **Testado em 01/01/2027, sem chave:** com `steamid` e `year`, uma conta pública devolveu 2025 e 2026: cerca de 180 KB por ano, com segundos e sessões no total, por mês e dos dez jogos mais jogados. Os outros jogos vêm só com número de sessões e porcentagem do tempo. `rtime_first_played_lifetime` traz a **primeira vez jogado**, por jogo.
- **Sem dados:** outra conta respondeu HTTP 200 com `response` vazio e `x-eresult: 15`, que lemos como acesso negado. Deve aparecer como "indisponível", nunca como zero.
- **Não testado:** as contas dos responsáveis. Não está em uso no site.

### Família Steam

- **Comprovado (Local):** o computador registra quando um jogo da família é aberto, e o manifesto do jogo instalado indica o dono da licença.
- Isso identifica jogos emprestados **já usados ou instalados ali**. A lista completa da família continua exigindo a credencial de sessão, que não recomendamos.

### Projetos existentes

| Projeto                                                                                | Como funciona                                                   | O que aproveitar                                                                                                       |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [Playnite](https://github.com/JosefNemec/Playnite) (MIT, C#)                           | Biblioteca de jogos madura e ativa                              | Pronto para uso, mas [só registra jogos abertos por ele](https://api.playnite.link/docs/manual/library/games/faq.html) |
| [GameActivity](https://github.com/Lacro59/playnite-gameactivity-plugin) (MIT, C#)      | Extensão do Playnite com sessões e gráficos                     | Ideias de estatísticas                                                                                                 |
| [SteamPlaytimeTracker](https://github.com/12Acorns/SteamPlaytimeTracker) (GPL-3.0, C#) | Mostra o histórico do `gameprocess_log.txt`; não coleta ao vivo | Confirma a fonte. A licença obriga a abrir sob GPL o que copiar seu código                                             |
| [steam-log-visualizer](https://github.com/vauxe/steam-log-visualizer) (MIT)            | O navegador lê os registros enviados                            | **Prova que a importação pela web funciona**                                                                           |
| [steam-playtime](https://github.com/gokender/steam-playtime) (sem licença informada)   | Agente local com SQLite que envia sessões a um servidor         | Mesmo desenho do coletor híbrido. Sem licença, não copiar código                                                       |

### Aplicativo leve, armazenamento e sincronização

Viável com técnicas comuns. É um desenho possível, não uma decisão:

1. Programa na bandeja do Windows, iniciado com a sessão do usuário, sem exigir administrador.
2. Guarda as sessões em um banco local SQLite, e o jogo nunca depende da internet.
3. Envia ao Supabase quando houver conexão. Cada sessão tem um identificador fixo, para o reenvio não duplicar. A fila local também cobre os períodos em que o projeto gratuito estiver pausado.
4. A pessoa entra com a própria conta. O programa leva só a chave publicável, que o Supabase considera [segura em aplicativos desktop](https://supabase.com/docs/guides/getting-started/api-keys) (Oficial) porque a RLS limita o acesso. A chave secreta nunca vai no programa.
5. Envia apenas jogo, início, fim e origem. Linhas de comando, pastas e nomes de processos ficam no computador.

**Avisos do Windows:** programa sem assinatura digital pode gerar alerta do SmartScreen, e [cada versão nova recomeça sem reputação](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation) (Oficial). Para dois usuários, é um incômodo aceitável.

### Coletor em Delphi

**Viável.** Ler arquivos, registro e processos, ficar na bandeja, usar SQLite e chamar HTTP são tarefas comuns em Delphi, que gera um executável único e leve.

| Critério          | Delphi                                                                                                                            | C# (.NET)                      |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Experiência atual | Um dos dois domina                                                                                                                | Nenhum informado               |
| Custo             | Community Edition gratuita, com [limite de receita](https://www.embarcadero.com/products/delphi/starter/faq) de US$ 5.000 por ano | Gratuito                       |
| Exemplos prontos  | Não encontramos                                                                                                                   | Playnite, SteamPlaytimeTracker |
| CI no GitHub      | A verificar: depende de licença no servidor                                                                                       | Suportado pelos runners padrão |
| Manutenção a dois | Só quem tem Delphi instalado compila                                                                                              | Qualquer um com o SDK gratuito |

**Atenção à licença:** segundo fontes secundárias, o limite considera toda a receita do desenvolvedor com contratos, não só a deste projeto. Quem trabalha com Delphi precisa conferir os termos ou usar uma licença própria.

### Comparação das arquiteturas

| Critério             | Web (atual)                 | Web com importação do registro            | Híbrida: web e coletor                    | Só desktop                                  |
| -------------------- | --------------------------- | ----------------------------------------- | ----------------------------------------- | ------------------------------------------- |
| Simplicidade         | Alta                        | Alta                                      | Média: dois programas                     | Média: um programa, mas sem site            |
| Custo                | Gratuito nos limites atuais | Igual                                     | Igual, mais licença se for o caso         | Gratuito; compartilhar exigiria um servidor |
| Precisão das sessões | Por dia, ou aproximada      | Alta para jogos da Steam nesse computador | Alta e automática                         | Alta e automática                           |
| Histórico passado    | Só Replay e conquistas      | Sim, até onde o registro alcança          | Sim, e não perde mais nada                | Sim                                         |
| Esforço da pessoa    | Nenhum                      | Enviar um arquivo de tempos em tempos     | Instalar uma vez                          | Instalar uma vez                            |
| Celular e outro PC   | Sim                         | Sim                                       | Sim                                       | Não                                         |
| Experiência a dois   | Sim                         | Sim                                       | Sim                                       | Difícil                                     |
| Manutenção           | Baixa                       | Baixa; o formato pode mudar               | Maior: versões, instalação e dois códigos | Média                                       |
| Jogos fora da Steam  | Não                         | Não                                       | Possível                                  | Possível                                    |

**Leitura técnica:** só desktop perde o uso no celular e o lado compartilhado do escopo. A híbrida é a mais completa e a mais trabalhosa. A web com importação entrega a maior parte do ganho sem mudar a arquitetura, e o leitor do registro define desde já o formato que um coletor usaria depois.

### Limitações desta pesquisa

- Um único computador. Falta conferir a cobertura no do segundo colaborador.
- Não testados: detecção ao vivo, Replay com conta real, sessões offline e Steam Deck.

## Riot Games

Pesquisa completa em GH-030. Já confirmado no [portal](https://developer.riotgames.com/docs/portal) em 31/12/2026:

- A chave de desenvolvimento é temporária e serve para testes.
- A chave pessoal é para o próprio desenvolvedor ou uma comunidade pequena e privada, com limite de 20 requisições por segundo e 100 a cada 2 minutos, por região. Não pode ser usada em aplicação aberta ao público.

Não confirmado: se a chave pessoal dá acesso ao Valorant, até onde vai o histórico e se um site publicado, mas usado só por nós dois, se enquadra na chave pessoal.

## Desempenho das imagens (GH-069)

31/12/2026 · Medido no Chromium, com 285 jogos de uma conta real, imagens do servidor da Steam e uma conexão simulada de 10 Mb/s com 60 ms de atraso e API respondendo em 150 ms. Mediana de três aberturas sem cache.

| Página              | Imagens visíveis prontas, antes | Depois  | Maior elemento (LCP) antes | Depois  |
| ------------------- | ------------------------------- | ------- | -------------------------- | ------- |
| Biblioteca          | 2132 ms                         | 1805 ms | 1656 ms                    | 1380 ms |
| Biblioteca, celular | 1749 ms                         | 1458 ms | 1740 ms                    | 1444 ms |
| Página do jogo      | 1753 ms                         | 1432 ms | 1760 ms                    | 1444 ms |
| Conquistas          | 1812 ms                         | 1550 ms | 1824 ms                    | 1564 ms |
| Histórico           | 1573 ms                         | 1445 ms | 1524 ms                    | 1392 ms |
| Visão geral         | Não medido                      | -       | 1384 ms                    | 1136 ms |

- **O gargalo era a fila, não o tamanho.** O programa pedia a conta, esperava, pedia os jogos, esperava e só então chegava às capas. Agora o HTML já traz esses pedidos (`src/components/preload.tsx`).
- **Já estava bom:** as imagens fora da tela só carregam perto de aparecer, a Biblioteca mostra 60 jogos por vez, e o navegador baixa várias em paralelo. A Steam guarda as imagens em cache por dez anos e troca o endereço quando elas mudam.
- **Descartado por falta de ganho:** virtualização da lista, limite próprio de pedidos simultâneos, processamento em paralelo e servidor de imagens no meio do caminho, que gastaria o plano gratuito.
- **Limite conhecido:** seis capas antigas de 285 só existem em PNG de cerca de 500 KB.

## Aba Loja (GH-070)

31/12/2026 · Testado sem chave, com `country_code: "BR"` e `language: "brazilian"`. **Nenhum destes endereços tem documentação oficial**: podem mudar sem aviso. Não confundir com a Steam Web API oficial, que exige chave e não traz preços.

| Dado                      | Fonte                                                            | Resultado                                                                                                          |
| ------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Ofertas                   | `IStoreQueryService/Query`, `price_filters.min_discount_percent` | Todos os jogos vieram com desconto. Funciona junto com `tagids_must_match`                                         |
| Em alta                   | `IStoreQueryService/Query`, `sort: 20`                           | 200 jogos, 44 lançados nos últimos 90 dias. Só o nosso filtro de data separa os lançamentos                        |
| Mais vendidos             | `IStoreTopSellersService/GetWeeklyTopSellers`                    | Ranking semanal por país, com os dados do jogo em `ranks[].item`                                                   |
| Preço                     | `best_purchase_option`, em qualquer consulta acima               | Centavos em texto, preço anterior, desconto e `active_discounts[].discount_end_date`. Grátis: `is_free`, sem preço |
| Novos e populares oficial | `store.steampowered.com/search/results`, `filter=popularnew`     | Só HTML. **Não usado:** seria ler a página com um robô                                                             |
| Destaques                 | `store.steampowered.com/api/featuredcategories`                  | 10 ofertas e 10 mais vendidos; os lançamentos vêm sem filtro de qualidade. **Não usado**                           |

- **O significado de `sort: 20` (em alta) é observação nossa.** Dos 44 lançamentos, 15 também estavam entre os 50 mais novos da lista oficial.
- **Tamanho:** 50 jogos com 20 marcadores ocupam cerca de 142 KB na resposta da Steam e de 23 a 25 KB na nossa.
- **Tempo:** oito buscas ao mesmo tempo responderam em cerca de 1 segundo, em servidor local.
- **Desconto que não pode ser anunciado:** a loja marca com `hide_discount_pct_for_compliance`. Nesse caso mostramos só o preço.
- **Edições:** a Steam trata "Enhanced" e o jogo original como números diferentes. Quem tem um pode ver o outro como novidade.
- **Cache da Cloudflare:** a [documentação](https://developers.cloudflare.com/r2/examples/cache-api/) diz que ele não tem efeito em `workers.dev`. Por isso as listas ficam no D1.
- **Não verificado:** limite de consultas da Steam nestes endereços e o processamento na Cloudflare.

## Família em grupo, mais jogados e fim da campanha (GH-082 a GH-085)

01/01/2027 · Testado sem chave. Endereços sem garantia de continuidade, como os da aba Loja.

- **Compatível com a Família Steam:** a loja traz a categoria 62 em cada jogo. Conferido com jogos conhecidos: Terraria e Stardew Valley têm; Red Dead Redemption 2, GTA V, EA SPORTS FC 27 e Counter-Strike 2 não têm.
- **Mais jogados:** `ISteamChartsService/GetMostPlayedGames` devolve 100 posições, com os dados do jogo junto.
- **Jogos Bestas:** três buscas por pares de marcadores (4136 e 3843, 4136 e 3859, 7178 e 3859), só com boas avaliações. Quanto mais no começo da lista o marcador aparece, mais o jogo sobe.
- **Fim da campanha:** em cerca de 106 jogos reais, a descrição em inglês identificou a conquista em cerca de 55. Portal, Skyrim, Celeste, God of War e Red Dead Redemption 2 ficaram sem classificação de propósito, porque a descrição não deixa claro. É observação nossa, não informação da Steam.
- **Não verificado:** processamento na Cloudflare e resultado com as contas reais.

## Lista de desejos e novidades dos jogos (GH-097 e GH-098)

Testado em 01/01/2027, sem chave.

- **`IWishlistService/GetWishlist`** está na [lista pública de APIs](https://api.steampowered.com/ISteamWebAPIUtil/GetSupportedAPIList/v1/) (Oficial), sem página de documentação. Cada item traz `appid`, `priority` e `date_added`, segundo os [Protobufs do SteamDatabase](https://github.com/SteamDatabase/Protobufs/blob/master/webui/service_wishlist.proto) (Comunidade). Lista fechada e vazia chegam iguais: `{"response":{}}`. **Falta confirmar** com uma conta real que tenha lista aberta. **Em uso.**
- **Preço e compartilhamento** dos jogos desejados: `GetItems`, como na aba Loja, em lotes de 25.
- **`ISteamNews/GetNewsForApp`** (Oficial): com `feeds=steam_community_announcements`, só anúncios do estúdio. A marca `patchnotes` indica atualização, mas nem todo estúdio a usa; `steam_award...` indica pedido de voto. Os títulos vieram em inglês mesmo pedindo português. **Em uso.**

## Lista de desejos própria (GH-100)

01/01/2027.

- **Pôr e tirar da lista da Steam: não há caminho oficial.** Na [lista pública de APIs](https://api.steampowered.com/ISteamWebAPIUtil/GetSupportedAPIList/v1/) (Oficial), `IWishlistService` só tem leitura: `GetWishlist`, `GetWishlistItemCount` e `GetWishlistSortedFiltered`. **Não usado.**
- **Busca por nome:** `IStoreQueryService/SearchSuggestions` responde sem chave, com nome, capa e preço. Não tem página na documentação, como o `Query` da aba Loja, e pode mudar. Testado em 01/01/2027. **Em uso.**
- **Menor preço histórico:** a Steam não informa. O site guarda só o que ele mesmo leu. Serviços de terceiros ficaram fora: exigiriam conta e chave novas.
- **Não verificado:** leitura de uma lista real aberta, limite de consultas da busca e processamento na Cloudflare.
