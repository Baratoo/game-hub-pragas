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

### Conclusão

A infraestrutura gratuita atende dois usuários. A maior restrição é a sincronização: uma vez por dia não permite saber o horário exato das sessões. Alternativas a avaliar em GH-021: sincronizar quando o usuário abre o site, agendar pelo banco (`pg_cron`), GitHub Actions agendado ou um serviço local (GH-016).

## Steam

Pesquisa de 31/12/2026 (GH-010 a GH-016). Nenhuma chave nem conta foi usada. Cada fato traz a força da evidência:

- **Oficial:** documentação ou termos da Valve ou do fornecedor citado.
- **Testado:** chamada pública feita por nós, sem chave.
- **Comunidade:** relato ou código de terceiros. Pode mudar ou estar errado; confirmar em GH-037.

### Visão consolidada

| Dado desejado                              | Viável?            | Tipo (SCOPE.md)             | Observação                                                           |
| ------------------------------------------ | ------------------ | --------------------------- | -------------------------------------------------------------------- |
| Comprovar a posse da conta Steam           | Sim                | não se aplica               | OpenID 2.0, sem senha                                                |
| Biblioteca e jogos nunca jogados           | Sim                | Histórico recuperável       | "Nunca jogado" é tempo igual a zero                                  |
| Horas totais por jogo                      | Sim                | Histórico recuperável       | Só o acumulado                                                       |
| Jogos das últimas duas semanas             | Sim                | Histórico recuperável       | Janela móvel                                                         |
| Data da última vez que jogou               | Provável           | Histórico recuperável       | Relatos: só para o dono da chave                                     |
| Data da primeira vez que jogou             | Incerto            | Histórico recuperável       | Método não documentado                                               |
| Conquistas com data                        | Provável           | Histórico recuperável       | Uma chamada por jogo                                                 |
| Percentual de conclusão                    | Sim                | Estimativa                  | Desbloqueadas ÷ total                                                |
| Nome, capa, gêneros e categorias           | Sim                | não se aplica               | Fontes sem documentação oficial                                      |
| Tempo jogado por dia, semana ou mês        | Daqui em diante    | Coleta contínua             | O passado não é recuperável                                          |
| Início, fim e duração das sessões          | Daqui em diante    | Coleta contínua, Estimativa | Exige consulta frequente ou serviço local                            |
| Amigos na Steam                            | Sim                | Histórico recuperável       | Depende da privacidade da lista                                      |
| Jogos em comum e comparações               | Sim, entre nós     | Estimativa                  | Para outros amigos, depende da privacidade e do consentimento        |
| Com quem jogou em cada sessão              | Não                | Registro manual             | Nenhum método encontrado                                             |
| Biblioteca da família Steam                | Não, com segurança | Registro manual             | Exigiria a credencial de sessão da conta                             |
| Status, progresso, notas, avaliações, mods | Não vem da API     | Registro manual             | Nenhum método encontrado; conquistas podem sugerir o fim da campanha |

**Conclusão:** a Steam entrega bem o estado atual (o que tenho, quanto joguei, o que conquistei), mas **não entrega o histórico de quando joguei**. Linha do tempo, sessões e retrospectivas só existem a partir do dia em que a coleta começar, completadas por conquistas com data e registros manuais.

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

**Recomendação técnica:** opção A. A decisão é de GH-019.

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
| `IStoreBrowseService/GetItems`                                                        | Nome, etiquetas e categorias por código e capa vertical, em lote     | Não documentado. Testado sem chave com oito jogos em uma chamada. Não trouxe gêneros                                                                                                       |

- **Endereço das capas:** mudou para um formato com código próprio por imagem (Testado). Não dá para montar o endereço só com o número do jogo; é preciso guardar o que a Steam informa.
- **Condições de uso:** os termos da API permitem mostrar "Steam Data" ao usuário, mas a propriedade continua da Valve e dos licenciantes. **Não encontramos permissão explícita para capas** obtidas pela loja. A opção mais prudente é exibi-las a partir do endereço da Steam, com link para a loja e aviso de que não há vínculo, sem copiar os arquivos para o nosso servidor ou repositório. Isto é avaliação técnica, não jurídica.
- **Alternativa:** mostrar só o nome e uma arte própria quando a capa faltar.
- Jogos removidos da loja podem não retornar nada. Guardar nome e dados quando forem obtidos.

### Histórico e sessões (GH-014)

**Fato central:** nenhum método documentado informa sessões ou tempo por dia. A API oferece o total e as duas últimas semanas. Outros projetos chegam ao mesmo ponto e [guardam fotografias diárias](https://github.com/manuelgrabowski/steam-playtime-to-sqlite) (Comunidade).

- Existe um método de sessões recentes, mas pelo nome atende responsáveis consultando a conta de filhos. Não serve para nós.
- O **Steam Replay** tem resumo anual, porém não encontramos API. Pode ajudar em um registro manual. Segundo a imprensa, não conta tempo offline.

| Forma de coleta                                        | O que revela                                          | Precisão                                                                                                                              |
| ------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Fotografia diária do total                             | Minutos por jogo entre duas fotografias               | Boa para o dia; não dá horário nem número de sessões                                                                                  |
| Fotografia ao abrir o site                             | Minutos desde a última visita                         | Baixa: vários dias viram um bloco só                                                                                                  |
| Consulta frequente de "em jogo" (`GetPlayerSummaries`) | Início e fim aproximados                              | Igual ao intervalo: a cada 5 minutos, erro de até 5 minutos em cada ponta. Exige detalhes públicos e não vê jogo offline ou invisível |
| Serviço local                                          | Início e fim reais, inclusive offline e fora da Steam | Alta, só no computador instalado                                                                                                      |

**Diária na prática:** se a coleta roda às 4h, jogar das 23h às 2h conta inteiro para um dia só. Se falhar um dia, o tempo não se perde, mas dois dias se misturam. Sessões que cruzam a hora da coleta podem ser divididas.

**Agendamento gratuito** (insumo para GH-021):

- Vercel Hobby: [uma vez por dia](https://vercel.com/docs/cron-jobs/usage-and-pricing) (Oficial).
- Supabase Cron: [até a cada segundo](https://supabase.com/docs/guides/cron), com chamada HTTP (Oficial). O consumo no plano gratuito ainda precisa ser avaliado.
- GitHub Actions: [mínimo de 5 minutos](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), com possíveis atrasos; em repositório público, desliga após 60 dias sem atividade (Oficial).

Para dois usuários, consultar a cada 5 minutos dá 288 chamadas por dia, porque uma chamada aceita até 100 contas.

### Amigos e família (GH-015)

- **Lista de amigos:** `GetFriendList` funciona com chave se a lista for pública; se for privada, responde 401. `GetPlayerSummaries` traz nome e avatar de até 100 contas por chamada ([ISteamUser](https://partner.steamgames.com/doc/webapi/ISteamUser)) (Oficial). A lista traz a data do início da amizade (Comunidade).
- **Jogos em comum e comparações:** cruzamento das bibliotecas. Entre os dois usuários do site é simples. Para outros amigos, exige perfil público e, pelos termos, que a própria pessoa peça.
- **Com quem jogou:** nenhum método encontrado. Dois usuários do site no mesmo jogo e horário permitem uma estimativa, que não prova que jogaram juntos.
- **Família Steam:** há métodos internos (`IFamilyGroupsService`), não documentados, que [exigem o token da sessão da pessoa](https://github.com/salah153/steam-family-library) (Comunidade). Sem ele, a resposta é 401 (Testado). Esse token dá acesso à conta e expira rápido: **não recomendamos usá-lo**.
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

Exige uma chave real, preenchida pela própria pessoa em `.env.local`, e autorização para o teste:

1. Campos realmente devolvidos por `GetOwnedGames` para o dono da chave e para o outro usuário, em especial a última vez jogado.
2. Se `ClientGetLastPlayedTimes` aceita chave comum e informa a primeira vez jogado.
3. Datas em `GetPlayerAchievements` e a resposta para perfil privado e jogo sem conquistas.
4. Jogos da família: a definição do cliente tem a opção `include_family_licenses`, mas relatos dizem que nenhum parâmetro os inclui.
5. Quanto tempo a Steam leva para atualizar o total depois da partida e como trata o tempo offline.
6. O domínio exigido no cadastro da chave antes de termos site e se contas limitadas podem criá-la.

### Decisões para tomarmos juntos

Lista em [DECISIONS.md](DECISIONS.md#em-aberto).

## Riot Games

Pesquisa completa em GH-030. Já confirmado no [portal](https://developer.riotgames.com/docs/portal) em 31/12/2026:

- A chave de desenvolvimento é temporária e serve para testes.
- A chave pessoal é para o próprio desenvolvedor ou uma comunidade pequena e privada, com limite de 20 requisições por segundo e 100 a cada 2 minutos, por região. Não pode ser usada em aplicação aberta ao público.

Não confirmado: se a chave pessoal dá acesso ao Valorant, até onde vai o histórico e se um site publicado, mas usado só por nós dois, se enquadra na chave pessoal.
