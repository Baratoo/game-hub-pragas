# Decisões

Uma decisão substituída não é apagada: marque-a como substituída e aponte a nova.

## Em aberto

Fora da primeira etapa. Podem esperar.

| Pergunta                                     | Recomendação técnica               |
| -------------------------------------------- | ---------------------------------- |
| Mostrar dados de amigos que não usam o site? | Só entre usuários do site (GH-033) |

## D-001: Monólito modular com Next.js

31/12/2026 · Aceita. Uma aplicação só é mais fácil de entender, testar e publicar. Microsserviços, Docker, Prisma e Redis ficam fora até haver necessidade comprovada e aprovação.

## D-002: Repositório público

31/12/2026 · Aceita, escolhida pelo responsável do projeto. Permite proteger a `main` e usar o GitHub Actions sem custo e serve como portfólio. Em troca, código e notebooks ficam visíveis: segredos e dados pessoais nunca entram.

## D-003: Node.js 24 LTS

31/12/2026 · Aceita, escolhida pelo responsável do projeto. A linha 22 perde suporte em abril de 2027. Versão fixada em `.nvmrc`.

## D-004: TypeScript 6 em vez de 7

31/12/2026 · Aceita. A versão 7 já existe, mas `eslint-config-next` 16.5.3 e `typescript-eslint` 8 pedem TypeScript menor que 6.1. Rever quando aceitarem a 7.

## D-005: ESLint 10

31/12/2026 · Aceita. O plano inicial previa a 9, porque três plugins usados pelo Next ainda não declaram suporte à 10. Na instalação, a 9 apareceu como obsoleta, e o modelo oficial do Next 16.5 já usa a 10. O lint foi executado com sucesso. Consequência: `pnpm peers check` mostra três avisos conhecidos (`import`, `jsx-a11y` e `react`).

## D-006: Supabase entra só quando for usado

**Substituída pela D-017.** 31/12/2026 · Aceita. Instalar os pacotes sem autenticação nem banco traria dependências paradas. Entram na Fase 3.

## D-007: Skills externas copiadas para o repositório

31/12/2026 · Aceita. A cópia funciona ao clonar, fixa o conteúdo revisado e mostra mudanças no Git. O custo é atualizar manualmente ([SKILLS.md](SKILLS.md)). O Superpowers é plugin e exige instalação por pessoa.

## D-008: Next.js Best Practices pela documentação oficial

31/12/2026 · Aceita. A Vercel encerrou essa skill e passou o conteúdo para a documentação incluída no pacote `next` e para o `AGENTS.md`.

## D-009: Sem Planning with Files e Grill Me

31/12/2026 · Aceita. Repetem o que os notebooks e o Superpowers já fazem.

## D-010: Backlog em arquivo e tarefas sem dono

31/12/2026 · Aceita. O `BACKLOG.md` fica junto do código e é lido pelo Claude. Os dois podem trabalhar na mesma tarefa; branches e avisos evitam conflitos.

## D-011: Autorizações reforçadas por permissões e hook

31/12/2026 · Aceita. Instruções podem ser esquecidas; permissões e hook funcionam sempre que o Claude usa a ferramenta. Não são barreira absoluta: a proteção real da `main` é a do GitHub. O que exige confirmação mudou na D-015.

## D-012: Deploy somente manual

31/12/2026 · Aceita. Nenhum push publica o site. O `vercel.json` já desliga deploys por Git, caso o projeto seja conectado por engano.

## D-013: Pull Request sem aprovação obrigatória

31/12/2026 · Aceita. A `main` exige Pull Request e CI verde, mas não a aprovação do outro colaborador. Com só duas pessoas, a exigência pararia um sempre que o outro estivesse ausente. A revisão continua bem-vinda.

## D-014: Processo proporcional à tarefa

31/12/2026 · Aceita. Notebooks são lidos uma vez por sessão, do backlog só as tarefas relevantes, e o fluxo completo do Superpowers fica para trabalho complexo. Reduz tokens e espera sem mudar as autorizações.

## D-015: Versionamento automático após a aprovação

31/12/2026 · Aceita, pedida pelo responsável do projeto. Aprovar uma alteração autoriza branch, commit, push, Pull Request e merge com CI verde, sem confirmação a cada passo. Confirmar tudo era burocracia demais para dois amigos. A segurança vem da `main` protegida, do CI e do hook, que ainda pergunta ou bloqueia quando há risco de perder trabalho. Dependências, arquitetura, infraestrutura e deploy continuam exigindo autorização.

## D-016: Arquitetura híbrida com coleta automática

31/12/2026 · Aceita, definida pelo responsável do projeto. Site e coletor local para Windows. O coletor recupera o histórico dos arquivos da Steam e registra novas sessões, sem importação manual. Registro manual só para o que não se obtém sozinho, como avaliações e anotações. A Steam é a plataforma principal; League of Legends e Valorant ficam para depois.

## D-017: Cloudflare no lugar de Vercel e Supabase

31/12/2026 · Aceita, definida pelo responsável do projeto. Workers para site e API, D1 como banco e Cron Triggers para tarefas agendadas, no plano gratuito. Um único fornecedor, e o banco não é pausado por falta de uso como no Supabase gratuito. Em troca, D1 não tem RLS nem login pronto: o isolamento fica na API e é coberto por testes.

## D-018: Coletor em C#/.NET

31/12/2026 · Aceita, definida pelo responsável do projeto. .NET 10 LTS, com suporte até novembro de 2028. Gratuito para os dois e compilado no CI. Delphi foi considerado viável, mas exigiria licença em cada computador.

## D-019: Site estático e API separada

31/12/2026 · Aceita com o plano da primeira etapa. Next.js gera páginas estáticas e o Worker cuida só da API, para caber nos 10 ms do plano gratuito. Alternativas: OpenNext ou vinext, que montam páginas no servidor, com risco de passar do limite. Detalhes em [ARCHITECTURE.md](ARCHITECTURE.md#por-que-o-site-é-estático).

## D-020: Entrar com a Steam

31/12/2026 · Aceita com o plano da primeira etapa. O SteamID é a identidade no site, com lista de pessoas permitidas. Evita senhas, cuja proteção adequada não cabe em 10 ms, e comprova de uma vez que a conta é da pessoa. Se a Steam recusar conexões vindas da Cloudflare, a alternativa é entrar com o GitHub, mantendo a comprovação da conta Steam.

## D-021: Só atribuir sessões com a conta comprovada

31/12/2026 · Aceita, pedida pelo responsável do projeto. O registro de sessões da Steam não diz a conta. Uma sessão só é atribuída quando todos os sinais daquele uso da Steam, entre uma abertura e outra, apontam para uma única conta e há sinal antes do início do jogo. As demais ficam no computador, sem conta, e nunca são enviadas. Na medição, 523 de 527 sessões foram identificadas.

## D-022: Dados locais e dados da API lado a lado

31/12/2026 · Aceita com a segunda etapa. O AppID da Steam liga tudo, e cada informação guarda a origem:

| Informação                                   | Onde fica                                   | Quem grava              |
| -------------------------------------------- | ------------------------------------------- | ----------------------- |
| Sessões medidas, com início e fim            | `play_sessions`                             | Coletor                 |
| Total acumulado, lido no computador          | `game_totals`, com `source = 'steam_local'` | Coletor                 |
| Total acumulado, informado pela API          | `game_totals`, com `source = 'steam_api'`   | Integração com a API    |
| Instalados e itens da Oficina                | `installed_games`, `workshop_items`         | Coletor, por computador |
| Uso da família, instalações e desinstalações | `family_games`, `install_events`            | Coletor                 |

- **Nunca somar origens:** os dois totais são o mesmo número da Steam visto de lugares diferentes, e as sessões já estão dentro dele. A tela escolhe uma origem ou mostra as duas identificadas.
- **Instalado é fato do computador**, não da conta. A licença só aparece quando comprovada.
- **Desconhecido é NULL**, nunca zero.
- O que sai do computador passa a incluir: jogos instalados e tamanho, tempo total e última vez jogado da conta conectada, códigos dos itens da Oficina, datas de uso da família e de instalação. O dono da licença, caminhos e outras contas não saem.

## D-023: Responsáveis na Cloudflare, convidados no site

31/12/2026 · Aceita, pedida por um dos responsáveis. O segredo `ALLOWED_STEAM_IDS` passa a definir os **responsáveis**, que entram sempre e liberam outras pessoas em Configurações. Os convidados ficam na tabela `allowed_people` e só usam o site. Assim ninguém tranca os responsáveis para fora, e um convidado não abre a porta para outros. Remover alguém corta o acesso na hora e mantém os dados.

## D-024: Identidade do Pragas em preto, grafite e roxo

Aprovada em 31/12/2026. O site ganha menu lateral, letra Archivo e o roxo do lenço como único destaque ([DESIGN.md](DESIGN.md)). O dourado fica só no emblema. Os gráficos são próprios, sem biblioteca nova: são colunas simples.

Os indicadores são calculados no navegador, a partir do histórico completo, buscado em páginas de 50. Isso evita mexer na API enquanto a integração com a Steam é feita. Com alguns milhares de sessões, vale criar um resumo pronto no servidor.

## D-025: Home gamer com sugestões da loja da Steam

31/12/2026 · Pedida por um dos responsáveis. A visão geral deixa de mostrar números e passa a dizer o que jogar.

- **Favorito e estado** são escolhas da pessoa e ficam em `user_games`, separados do que vem da Steam. Jogo sem estado e com tempo jogado entra em "Retomar": a Steam não informa se um jogo foi terminado.
- **Recomendações** partem dos três jogos com mais tempo recente (o peso cai à metade em 90 dias) e buscam na loja os mais procurados com os mesmos dois gêneros principais, com pelo menos 75% de avaliações positivas e 200 avaliações. Conteúdo sexual explícito fica de fora.
- **Nada é guardado:** a loja é consultada a cada abertura da página. Só números de jogos e gêneros vão para a Steam, nunca quem perguntou.
- **Limite conhecido:** um jogo comprado e nunca aberto pode ser sugerido, até a biblioteca da conta ser lida (D-029).

## D-026: Conta da Cloudflare só do projeto

31/12/2026 · Pedida por um dos responsáveis. O projeto saiu da conta pessoal de um deles para uma conta própria, gratuita, em que **os dois podem publicar**, com o mesmo login, por escolha deles. Assim ninguém enxerga os outros projetos da conta pessoal.

- **Endereço:** `game-hub-pragas.pragasdev.workers.dev`. O antigo leva ao novo enquanto o atalho existir.
- **`account_id` fixo em `wrangler.jsonc`:** publicar com o login errado falha, em vez de criar um site repetido.
- **Deploy continua manual e com autorização** (D-012). Ter acesso não muda isso.

## D-027: Menu no topo e setas nas fileiras

31/12/2026 · Pedida por um dos responsáveis. Substitui o menu lateral da GH-056.

- **Menu horizontal** no topo: as capas ganham a largura inteira da tela. Saem `sidebar`, `tooltip` e `use-mobile`, que só ele usava.
- **Setas** no lugar da barra de rolagem. A lista continua sendo uma rolagem comum do navegador, então dedo, teclado e leitor de tela funcionam sem código extra nem biblioteca nova.

## D-028: Capa que se expande com dados da loja

31/12/2026 · Pedida por um dos responsáveis. Muda a regra de que a capa nunca aumenta: ela continua do mesmo tamanho na fileira, e uma peça maior abre **por cima** dela.

- **Só com o mouse**, parado por 350 ms, para não abrir ao atravessar a página. No toque, a capa continua sendo um link; a página inicial mostra gêneros e sinopse do destaque.
- **Trailer curto da própria loja**, de 2 a 3 MB, sem som e direto do endereço da Steam. Não toca para quem prefere menos animação ou economiza dados, nem em jogo com aviso de conteúdo sexual explícito.
- **Uma consulta por jogo**, só quando a capa abre, e uma vez por visita (`GET /api/store/:id`). Nada vai para o banco. Só o número do jogo sai para a Steam.
- **Sem biblioteca nova:** usa o `PreviewCard` do Base UI, já instalado.

## D-029: Biblioteca completa pela API oficial da Steam

31/12/2026 · Pedida por um dos responsáveis. A aba Jogos vira **Biblioteca** e passa a listar a conta inteira. `/jogos` e `/coleta` levam a `/biblioteca`.

- **Uma chave só**, no segredo `STEAM_API_KEY`, enviada em cabeçalho, nunca no endereço. É opcional: não entra em `secrets.required`, para não impedir quem publica.
- **Origens separadas (D-022):** a API grava com `source = 'steam_api'`. A tela usa o maior entre conta, computador e sessões, nunca a soma.
- **Jogo da conta é só o que a Steam lista.** Jogo da família ou visto só no computador continua na biblioteca, identificado como de fora.
- **Zero não é desconhecido.** "Nunca jogado" exige que a Steam informe zero. Perfil fechado, tempo escondido ou falha viram aviso, e nada do que já foi lido é apagado.
- **Poucas consultas:** uma chamada traz a biblioteca. Conquistas só de jogos com tempo novo, 8 por pedido. Loja em lotes de 25, renovada a cada 30 dias. Cada pedido faz um só tipo de trabalho, porque o plano gratuito dá 10 ms por pedido e os lotes maiores mediram 12 ms. Descrição, imagens e DLCs só quando alguém abre a página do jogo, com cache de 7 dias. A leitura é automática, sem botão: de hora em hora no servidor e ao abrir a Biblioteca, com espera de 5 minutos entre pedidos.
- **Conquistas em JSON**, uma linha por jogo e pessoa: quem junta com a lista do jogo é o navegador, para caber nos 10 ms do plano gratuito.

## D-030: Jogo removido da biblioteca e filtros combinados

31/12/2026 · Pedida por um dos responsáveis.

- **"Fora da conta" não prova reembolso.** Quer dizer só que a Steam não lista o jogo na conta. Numa conta real, a maioria eram gratuitos já jogados, jogos encerrados e demonstrações. Por isso nada é apagado sozinho: a pessoa aprova a lista, e a remoção vale só para ela.
- **Apagar não basta.** A Steam guarda no computador o tempo de todo jogo já aberto, e o coletor o reenvia. A tabela `removed_games` marca o que saiu, e toda gravação ignora esses jogos, inclusive nas sugestões.
- **Volta em dois casos:** a Steam lista o jogo na conta de novo, ou ele é jogado depois da remoção.
- **Filtros:** na mesma categoria basta atender a uma opção; entre categorias, a todas. "Mostrar só" é a exceção: favoritos e instalados valem juntos.
- **"Adicionados recentemente"** usa a data em que o site viu o jogo na conta pela primeira vez (`owned_games.first_seen_at`). A Steam não informa a data da compra, então tudo o que já estava na conta na primeira leitura tem a mesma data.
- **Sem biblioteca nova:** painel, caixas de seleção e opções vêm do Base UI, já instalado.

## D-031: API antes de arquivo local, e a família pela sessão da pessoa

31/12/2026 · Pedida por um dos responsáveis. Muda a ordem de preferência das fontes daqui em diante.

- **Primeiro, a API.** Preferir a API oficial da Steam, depois as APIs internas dela e as de terceiros confiáveis. O coletor fica para o que só o computador sabe: sessões, instalações e mods. Não interpretar arquivo interno da Steam quando houver uma API confiável.
- **Família por `IFamilyGroupsService`**, a mesma API do aplicativo da Steam. A pessoa entra lendo um **QR Code** com o celular, em uma janela do coletor. É uma sessão própria, criada para isso: nada é extraído do cliente nem do navegador, e o coletor não conhece a senha.
- **A sessão nunca sai do computador.** Fica cifrada pelo Windows (DPAPI) para aquele usuário. O site recebe só o resultado: nome da família, SteamID dos membros, jogos, donos, motivo do bloqueio e o tempo de quem conectou. Sem preço, pedido de compra nem dado de controle dos pais.
- **O coletor só lê.** Usa quatro métodos de consulta. Não convida, não remove nem aprova nada.
- **A conta do QR Code precisa ser a mesma do site**, para não atribuir dados à pessoa errada.
- **Renovação automática até cerca de 7 meses.** A Steam dá um prazo fixo, e então pede um QR Code novo. Dá para encerrar antes, em "Desconectar" no coletor ou nos dispositivos autorizados da Steam.
- **Basta um membro conectar** para a lista valer para os outros membros que usam o site. O tempo de jogo é sempre pessoal: só aparece o de quem conectou.
- **Não é disponibilidade em tempo real.** Mostramos quantas cópias existem, não se alguém está usando uma. Sessões do nosso banco também não provam isso.
- **Alternativa se a API interna mudar:** a última leitura continua no ar, com aviso, e a Biblioteca segue pela API oficial, que não traz a família.

## D-032: Loja com listas públicas no servidor e gosto calculado no navegador

31/12/2026 · Pedida por um dos responsáveis.

- **O servidor só entrega dados públicos**, iguais para todos: ofertas, em alta, mais vendidos e buscas por gênero. Quem escolhe o que combina com a pessoa é o navegador dela, com a biblioteca que `/api/local` já lhe entrega. Assim nenhuma recomendação passa pelo servidor nem é guardada (D-025 continua valendo), uma pessoa não tem como consultar a de outra, e a conta não gasta os 10 ms do plano gratuito.
- **As listas públicas ficam no banco**, em `store_labels`, um pedaço de até 50 jogos por linha, sem tabela nova. O cache da Cloudflare não funciona em endereços `workers.dev`. A resposta junta os textos sem abrir o JSON.
- **Renovação:** cada pedaço vence em uma hora. A tarefa periódica renova um por passagem, depois de biblioteca e conquistas; quem abre a página recebe o que há e dispara a renovação de mais um. O preço pode atrasar: o que vale é o da Steam.
- **"Em alta" é nossa busca, e não a lista "Novos e populares" da Steam**, que só existe como página pronta. Os termos da Steam proíbem robôs navegando no site.
- **`/api/local` informa os jogos removidos** pela própria pessoa, para não sugeri-los de novo.

### Como o gosto é calculado (GH-071)

Em `src/features/shop/taste.ts`, com testes em `tests/unit/taste.test.ts`:

- **Dois retratos:** o do momento usa as duas últimas semanas e os jogos abertos há até 90 dias, que perdem metade do peso a cada mês; o do histórico usa as horas totais amortecidas, favoritos, finalizados e "Quero jogar". Jogo abandonado e programa não contam.
- **Equilíbrio:** o momento fica com 30% a 60% das vagas, conforme as horas das últimas duas semanas (60% a partir de 15 horas). As vagas são divididas, e não só as notas: na avaliação, três dias de um gênero novo tomavam a página inteira de quem tinha anos de outro.
- **Marcadores comuns valem pouco.** "Um jogador" aparece em quase tudo e não diz nada do gosto.
- **Sem dados suficientes** (menos de três jogos com uma hora, favoritos ou "Quero jogar"), só há destaques gerais, com esse nome.
- **Ficam de fora** os jogos da biblioteca, os removidos, os que a família já compartilha e outras edições do mesmo jogo, comparadas pelo nome.
- **Todo motivo mostrado é verificável:** cita um jogo da própria pessoa e o que se sabe dele.

## D-033: O coletor se atualiza sozinho pelas versões do GitHub

31/12/2026 · Pedida por um dos responsáveis.

- **Fonte única:** a última versão publicada em `Baratoo/game-hub-pragas`, por HTTPS. O programa só aceita arquivo desse endereço, com o tamanho e o SHA-256 informados pelo GitHub e a versão igual à da etiqueta. Nunca volta para uma versão menor.
- **Limite dessa conferência:** ela garante que o arquivo é o publicado, não quem publicou. Quem invadir uma conta com acesso ao repositório pode lançar um programa malicioso. Assinar o arquivo reduziria o risco, mas certificado é pago e uma chave própria precisaria ficar nos dois computadores. A proteção é a verificação em duas etapas no GitHub.
- **Lançar passa a ser instalar.** Cada versão do coletor continua exigindo autorização.
- **Reaproveita o instalador:** o arquivo baixado fecha o antigo e ocupa o lugar dele, com o mesmo código de quem abre à mão. Se a troca falhar, o antigo volta a rodar.
- **Versão mínima por tela**, em `src/lib/collector.ts`. O coletor informa a versão no cabeçalho de cada envio; sem essa informação, é tratado como antigo.
- **Sem biblioteca nova.**

## D-034: Versões visíveis e aviso de atualização

31/12/2026 · Pedida por um dos responsáveis.

- **Dois avisos separados**, pequenos, embaixo à direita: um para o site, outro para o coletor. Fechar vale para aquela versão. As versões em uso ficam no rodapé.
- **Quando confere:** ao abrir a página, a cada dez minutos e ao voltar para a aba.
- **Versão do site:** os dois primeiros números vêm do `package.json`; o último é a quantidade de commits da `main`, calculada no build. Sobe sozinho e não cria conflito entre nós dois. A aba aberta compara com o arquivo `/version.json`, que não gasta processamento.
- **Versão do coletor:** a página pergunta direto ao GitHub, para nunca anunciar uma versão que ainda não foi lançada. A política de segurança do site libera só esse endereço. O GitHub vê o endereço de internet de quem abre o site, como a Steam já vê nas imagens. A resposta vale por 5 minutos em todas as abas, porque o GitHub aceita 60 perguntas por hora de cada internet e o coletor usa a mesma cota. Se ele não responder, vale a última resposta.
- **Botão do coletor:** abre `gamehub-pragas://atualizar`, que o coletor 0.5.0 registra no Windows. Qualquer página poderia usar esse endereço, por isso ele só manda procurar a versão publicada, o que já acontece de hora em hora, e não aceita mais nada. Antes da 0.5.0, o botão leva ao download.
- **Só no Windows e só para computador usado nos últimos 30 dias.** No celular, o aviso do coletor não aparece.

## D-035: O hook recusa com alternativa em vez de esperar

31/12/2026 · Aceita, pedida por um dos responsáveis. Complementa a D-011 e a D-015.

- **Problema:** de 610 comandos e ferramentas externas usados em um computador, 108 paravam para pedir autorização, todos pelo hook. No modo automático, só o pedido do hook espera uma pessoa.
- **Recusa em vez de espera** quando há um caminho seguro equivalente: `git checkout` e `npx`. A resposta diz qual é.
- **Brechas fechadas:** listar as variáveis do computador é bloqueado. `playwright install`, mover por cima de outro arquivo e scripts com nome de publicação ou migration pedem autorização.
- **Continua perguntando:** deploy, banco remoto, dependências, inclusive `pnpm install --frozen-lockfile`, exclusões e o que pode descartar trabalho.
- **O Claude não afrouxa o próprio hook.** Liberações são preparadas e testadas por ele, mas aplicadas à mão por um dos responsáveis e revisadas em Pull Request.

## D-036: Finalizado é o fim da campanha, não 100%

01/01/2027 · Pedida por um dos responsáveis.

- **Regra:** o jogo conta como finalizado quando a pessoa ganhou a conquista que encerra a campanha. Ter todas as conquistas, sozinho, não basta.
- **Como a conquista é reconhecida:** pela descrição em inglês na Steam, com uma lista curta de expressões, como terminar o jogo ou a história principal. Capítulo, ato, ilha ou parte de uma coletânea não conta. Ninguém escolhe à mão.
- **Na dúvida, nada é classificado.** Muitos jogos não têm essa conquista ou a escondem. Neles, a pessoa marca "Finalizado".
- **A escolha da pessoa vale mais**, exceto quando é mais antiga que o fim da campanha: quem marcou "Em andamento" e depois zerou aparece como "Zerado". "Abandonado" sempre vale.
- **Onde fica:** os números das conquistas do fim vão em `game_details`, iguais para todos. A data de cada pessoa continua só no progresso dela.

## D-037: O que a família vê de cada um

01/01/2027 · Consequência do pedido de recomendações em grupo; a confirmar pelos dois responsáveis.

- **Compartilhado:** o peso de cada gênero no gosto da pessoa, quais jogos da família ela jogou por mais de uma hora e quais finalizou.
- **Nunca compartilhado:** horas, datas, sessões e jogos dela que não estão na família nem na conta de quem pergunta.
- **Quem vê:** só membros atuais da mesma Família Steam. Quem não usa o site aparece como fora da conta, sem gosto inventado.
- **Compras:** só jogos com a categoria "Compartilhamento em família" na loja. Sem essa informação, o jogo não entra.
- **Nada é gravado:** o grupo é calculado na hora, a partir dos históricos individuais, que não mudam.

## D-038: Lista conferida para o fim da campanha

01/01/2027 · Pedida por um dos responsáveis. Completa a D-036.

- **Motivo:** jogos como Horizon e Spider-Man descrevem a cena final ("Save Harlem") sem dizer que o jogo acabou. Nenhuma regra de texto reconhece isso sem também errar.
- **Solução:** uma lista curta em `worker/endings.ts`, com a conquista da última missão ou do último chefe de cada jogo. Ela soma-se à regra do texto, que continua valendo para todos.
- **Para entrar na lista:** a conquista não pode sair antes do fim da história. Na dúvida, o jogo fica de fora e a pessoa marca à mão.
- **Muda na D-036:** "ninguém escolhe à mão" deixa de valer para esses jogos. Assistir aos créditos não conta mais: em alguns jogos, dá para abri-los no menu.
- **Mudou a lista ou a regra?** Jogo já lido só é lido de novo depois de 90 dias. Uma migration como a `0011` adianta isso.
- **Fontes:** descrições públicas da Steam. No [Palworld](https://allthings.how/palworld-1-0-ending-and-the-zenara-astralym-final-boss-explained/) e no [007 First Light](https://www.powerpyx.com/007-first-light-trophy-guide-roadmap/), também guias do final.

## D-039: Provas e pistas do fim da campanha

01/01/2027 · Aprovada por um dos responsáveis. Completa a D-036 e a D-038.

- **Prova** marca o jogo como zerado sem perguntar: descrição da conquista, nome interno inteiro (`FINISH_GAME`, `beatGame`), lista conferida ou 100% das conquistas, em jogos com 10 ou mais.
- **Pista** só gera a pergunta "Você zerou?": o jogo foi lido, nada nele prova o fim e a pessoa fez dois terços das conquistas ou mais. A resposta vira o estado do jogo e pode ser mudada.
- **Não servem de prova:** último capítulo numerado e conquistas ocultas em sequência, que erraram em boa parte de 190 jogos reais, e horas ou sessões, que não dizem se a história acabou.
- **Muda na D-036:** 100% das conquistas passa a contar. A data fica em `player_progress.completed_at`, e conquistas novas de uma DLC não a apagam.
- **Limite aceito:** em jogo sem história, 100% também aparece como zerado. A pessoa pode trocar o estado.

## D-040: Lista de desejos compartilhada só quando já é pública

01/01/2027 · Consequência do pedido da lista de desejos da família; a confirmar pelos dois responsáveis. Completa a D-037.

- **Compartilhado:** os jogos da lista de desejos de cada membro que usa o site. A leitura é feita sem chave, então só vem o que a pessoa já deixa aberto na Steam. Fechar a lista lá a apaga daqui na leitura seguinte.
- **Não lemos** a lista de quem está na família mas não usa o site: os termos da Steam pedem que a busca seja a pedido da pessoa.
- **Leitura ao abrir a página**, um passo por pedido, em vez da tarefa periódica: ela já está cheia, e cada pedido tem 10 ms de processamento.
- **Separado do "Quero jogar"**, que é uma escolha feita no site. Nada lido da Steam muda o estado de um jogo.

## D-041: A entrada se renova com o uso

01/01/2027 · Parte das melhorias pedidas por um dos responsáveis.

- **Motivo:** a entrada vencia 30 dias depois do login, mesmo para quem usa o site todo dia.
- **Regra:** abrir o site renova a entrada por mais 30 dias, no máximo uma vez por dia. Trinta dias sem uso, e ela vence como antes.
- **Não muda:** o cookie tem as mesmas proteções, sair apaga a entrada na hora e tirar alguém da lista vale no pedido seguinte.
- **Limite aceito:** um cookie copiado de um computador também se renova enquanto for usado. Sair naquele navegador o invalida.

## D-042: Lista de desejos própria, sem escrever na Steam

01/01/2027 · Pedida por um dos responsáveis. Completa a D-040.

- **A lista fica no site.** A API pública da Steam só lê a lista de desejos; não há endereço oficial para pôr ou tirar jogos. Usar a sessão da pessoa para isso seria inseguro e ficou de fora.
- **Cópia em um sentido só:** "Copiar da Steam" traz os jogos de uma lista aberta. Tirar aqui não muda nada lá.
- **Menor preço é o que o site já viu.** A Steam não informa o histórico. A tela diz desde quando o site acompanha.
- **Leitura de preços:** até 25 jogos a cada 20 minutos, só os lidos há mais de 6 horas. Abrir a página relê os de mais de 3 horas. Vale para todos, porque o preço é o mesmo.
- **Aviso automático, sem configuração:** um por promoção. Conta como nova quando o último preço lido era cheio, ou quando a promoção anterior já tinha acabado. A data de fim identifica a oferta: uma leitura falha no meio não repete o aviso. Mais desconto na mesma promoção também não.
- **Avisos dentro do site**, no canto da tela e ao lado de Desejos no menu, até a pessoa ver. Não há e-mail nem aviso com o site fechado.
- **Sem preço desejado e sem coração.** Os dois existiram na primeira versão e saíram antes de publicar: o aviso automático basta, e o botão poluía as capas.
- **Um menu só** (`GameMenu`) para todo jogo. O menu do navegador continua fora dos jogos.
- **Comprado** é só o que está na conta Steam da pessoa. Jogo emprestado pela família aparece como tal e continua na lista.
- **Família:** a lista do site só aparece para a família se a pessoa ligar a opção.
