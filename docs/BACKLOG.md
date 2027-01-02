# Backlog

Fonte principal das tarefas. Issues do GitHub servem para problemas e ideias; quando aprovados, viram uma tarefa aqui.

**Prioridades:** P0 essencial ou bloqueador · P1 alta · P2 importante, não bloqueador · P3 melhoria ou futuro.

**Status:** Pendente · Em andamento · Em revisão · Bloqueada · Concluída.

As tarefas **não têm dono**: os dois podem trabalhar na mesma. "Em andamento" apenas avisa que há trabalho em curso; as branches mostram onde. "Concluída" exige todos os critérios verificados.

Tarefa nova usa o próximo número livre. Se os dois criarem o mesmo número em paralelo, a última a entrar na `main` é renumerada.

## Visão geral

| ID     | Tarefa                                          | Prioridade | Status     | Depende de             |
| ------ | ----------------------------------------------- | ---------- | ---------- | ---------------------- |
| GH-001 | Criar a aplicação base                          | P0         | Concluída  | nenhuma                |
| GH-002 | Criar testes automatizados básicos              | P0         | Concluída  | GH-001                 |
| GH-003 | Criar CLAUDE.md e notebooks                     | P0         | Em revisão | nenhuma                |
| GH-004 | Instalar skills, plugin e subagents             | P0         | Em revisão | GH-001                 |
| GH-005 | Configurar permissões e hook de proteção        | P0         | Em revisão | GH-001                 |
| GH-006 | Publicar o repositório no GitHub                | P0         | Concluída  | GH-001, GH-002, GH-003 |
| GH-007 | Validar o CI no GitHub                          | P0         | Concluída  | GH-006                 |
| GH-008 | Proteger a branch main                          | P0         | Em revisão | GH-007                 |
| GH-009 | Validar no segundo computador                   | P0         | Em revisão | GH-006                 |
| GH-036 | Automatizar o versionamento                     | P0         | Em revisão | GH-008                 |
| GH-010 | Investigar autenticação Steam                   | P0         | Concluída  | GH-006                 |
| GH-011 | Investigar biblioteca e horas jogadas           | P0         | Concluída  | GH-006                 |
| GH-012 | Investigar conquistas                           | P1         | Em revisão | GH-011                 |
| GH-013 | Investigar informações e capas dos jogos        | P1         | Concluída  | GH-011                 |
| GH-014 | Investigar histórico e sessões                  | P1         | Concluída  | GH-011                 |
| GH-015 | Investigar amigos e família Steam               | P2         | Concluída  | GH-010                 |
| GH-016 | Investigar serviço local de sessões             | P3         | Concluída  | GH-014                 |
| GH-037 | Confirmar a API da Steam com uma chave real     | P1         | Pendente   | GH-011, GH-012         |
| GH-038 | Investigar arquitetura desktop ou híbrida       | P1         | Concluída  | GH-014, GH-016         |
| GH-039 | Preparar o repositório para web, API e coletor  | P0         | Concluída  | nenhuma                |
| GH-040 | Criar o banco D1 e a base da API                | P0         | Concluída  | GH-039                 |
| GH-022 | Entrar com a Steam                              | P0         | Concluída  | GH-040                 |
| GH-026 | Publicar na Cloudflare                          | P0         | Concluída  | GH-022                 |
| GH-041 | Parear o coletor com a conta                    | P0         | Concluída  | GH-022                 |
| GH-042 | Recuperar o histórico local da Steam            | P0         | Concluída  | GH-039                 |
| GH-043 | Acompanhar novas sessões em segundo plano       | P0         | Concluída  | GH-042                 |
| GH-044 | Sincronizar sem duplicar                        | P0         | Concluída  | GH-041, GH-043         |
| GH-045 | Mostrar o histórico de sessões no site          | P0         | Concluída  | GH-040, GH-022         |
| GH-046 | Validar a primeira versão de ponta a ponta      | P0         | Em revisão | GH-026, GH-044, GH-045 |
| GH-047 | Aplicar a identidade do Pragas Club             | P1         | Concluída  | GH-045                 |
| GH-048 | Criar o banco e a API dos dados locais          | P0         | Concluída  | GH-044                 |
| GH-049 | Coletar jogos instalados, horas e movimentações | P0         | Concluída  | GH-048                 |
| GH-050 | Coletar uso da família e itens da Oficina       | P1         | Concluída  | GH-048                 |
| GH-051 | Tornar o coletor mais resistente a falhas       | P0         | Concluída  | GH-044                 |
| GH-052 | Mostrar os dados do computador no site          | P1         | Concluída  | GH-048                 |
| GH-053 | Registrar sessões a partir de 10 segundos       | P1         | Concluída  | GH-043                 |
| GH-054 | Buscar as capas que faltam em lote              | P1         | Concluída  | GH-013                 |
| GH-055 | Liberar pessoas pela página Configurações       | P1         | Em revisão | GH-022                 |
| GH-056 | Criar a identidade visual e refazer as telas    | P1         | Concluída  | GH-052                 |
| GH-057 | Transformar a visão geral em uma home gamer     | P1         | Concluída  | GH-056                 |
| GH-058 | Listar os jogos e abrir a página de cada um     | P1         | Concluída  | GH-057                 |
| GH-059 | Mudar para a conta da Cloudflare do projeto     | P1         | Em revisão | GH-058                 |
| GH-060 | Menu no topo e fileiras com setas               | P1         | Concluída  | GH-059                 |
| GH-061 | Acabamento da interface                         | P2         | Concluída  | GH-060                 |
| GH-062 | Vitrine na visão geral                          | P1         | Concluída  | GH-061                 |
| GH-063 | Site em monitores maiores que o Full HD         | P1         | Concluída  | GH-062                 |
| GH-064 | Ler a biblioteca completa da conta Steam        | P0         | Em revisão | GH-058                 |
| GH-065 | Acertos da Biblioteca com contas reais          | P1         | Concluída  | GH-064                 |
| GH-066 | Leitura automática e aplicativos sem nome       | P1         | Em revisão | GH-065                 |
| GH-067 | Mostrar os jogos da Família Steam               | P1         | Em revisão | GH-064                 |
| GH-068 | Painel de filtros e jogos fora da conta         | P1         | Concluída  | GH-064                 |
| GH-069 | Acelerar as imagens                             | P1         | Concluída  | GH-064                 |
| GH-070 | Loja: dados públicos da Steam                   | P1         | Em revisão | GH-064                 |
| GH-071 | Loja: cálculo da recomendação pessoal           | P1         | Em revisão | GH-070                 |
| GH-072 | Loja: página                                    | P1         | Em revisão | GH-071                 |
| GH-073 | Loja: banners e descobertas                     | P1         | Em revisão | GH-072                 |
| GH-074 | Coletor que se atualiza sozinho                 | P1         | Em revisão | GH-067                 |
| GH-075 | Loja: prévia com trailer em todas as seções     | P1         | Em revisão | GH-072                 |
| GH-076 | Aviso de versão nova do site e do coletor       | P1         | Em revisão | GH-074                 |
| GH-077 | Loja: prévia sem cobrir os vizinhos             | P1         | Em revisão | GH-075                 |
| GH-078 | Trailer certo em qualquer posição da galeria    | P1         | Em revisão | GH-062                 |
| GH-079 | Loja: trailer nos destaques                     | P1         | Em revisão | GH-078                 |
| GH-080 | Loja: novo visual dos destaques                 | P1         | Em revisão | GH-079                 |
| GH-081 | Menos pausas por autorização                    | P1         | Em revisão | GH-005                 |
| GH-082 | Fim da campanha pela conquista                  | P1         | Em revisão | GH-064                 |
| GH-083 | Família, Jogos Bestas e família na Biblioteca   | P1         | Em revisão | GH-067, GH-071         |
| GH-084 | Visão geral como central                        | P1         | Em revisão | GH-082                 |
| GH-085 | Loja: rankings e acertos da interface           | P1         | Em revisão | GH-080                 |
| GH-086 | Histórico enxuto                                | P1         | Em revisão | GH-084                 |
| GH-087 | Início como vitrine das outras abas             | P1         | Em revisão | GH-083, GH-084, GH-086 |
| GH-088 | Estado do jogo pelo botão direito               | P1         | Em revisão | GH-083                 |
| GH-089 | Só jogos no Histórico                           | P1         | Em revisão | GH-086                 |
| GH-090 | Reconhecer mais campanhas terminadas            | P1         | Em revisão | GH-082                 |
| GH-091 | Mais provas de que o jogo acabou                | P1         | Em revisão | GH-090                 |
| GH-092 | Escolher quem vai jogar em família              | P1         | Em revisão | GH-083                 |
| GH-095 | Biblioteca e Início mais rápidos                | P1         | Em revisão | GH-087                 |
| GH-096 | Aviso do coletor, volta à Biblioteca e entrada  | P1         | Em revisão | GH-095                 |
| GH-097 | Lista de desejos da família                     | P1         | Em revisão | GH-067, GH-070         |
| GH-098 | Novidades dos jogos da pessoa                   | P2         | Em revisão | GH-084                 |
| GH-099 | Uso no celular e telas de erro                  | P1         | Em revisão | GH-095                 |
| GH-100 | Lista de desejos própria, com preços e avisos   | P1         | Em revisão | GH-070, GH-097         |
| GH-101 | Página Família mais curta                       | P1         | Em revisão | GH-097, GH-100         |
| GH-024 | Mostrar a biblioteca pessoal                    | P0         | Em revisão | GH-037, GH-046         |
| GH-025 | Registrar o status pessoal dos jogos            | P1         | Concluída  | GH-024                 |
| GH-027 | Criar a linha do tempo e as sessões             | P1         | Pendente   | GH-046                 |
| GH-028 | Registrar anotações, avaliações e conquistas    | P1         | Pendente   | GH-012, GH-025         |
| GH-029 | Criar estatísticas pessoais                     | P2         | Pendente   | GH-027                 |
| GH-030 | Investigar as APIs da Riot                      | P2         | Pendente   | GH-046                 |
| GH-031 | Integrar League of Legends                      | P2         | Pendente   | GH-022, GH-030         |
| GH-032 | Integrar Valorant                               | P3         | Pendente   | GH-022, GH-030         |
| GH-033 | Criar experiências compartilhadas               | P3         | Pendente   | GH-015, GH-027         |
| GH-034 | Criar retrospectivas                            | P3         | Pendente   | GH-029                 |

## Fase 0: Fundação

### GH-001: Criar a aplicação base

Next.js, TypeScript strict, Tailwind, shadcn/ui, ESLint, Prettier e página inicial.

Prioridade: P0 · Status: Concluída · Depende de: nenhuma

- [x] Página mostra Game Hub Pragas e Minha vida gamer
- [x] Lint, formatação, typecheck e build passam
- [x] Funciona em celular e desktop

### GH-002: Criar testes automatizados básicos

Vitest para unidades e Playwright para a página no navegador.

Prioridade: P0 · Status: Concluída · Depende de: GH-001

- [x] Testes unitários passam
- [x] Testes e2e passam em tamanho de desktop e celular

### GH-003: Criar CLAUDE.md e notebooks

Documentação que permite continuar o projeto sem conversas anteriores.

Prioridade: P0 · Status: Em revisão · Depende de: nenhuma

- [ ] Todos os documentos têm conteúdo real
- [ ] Links internos funcionam
- [ ] Os dois colaboradores leram e concordam

### GH-004: Instalar skills, plugin e subagents

Skills externas revisadas, skills próprias, Superpowers e subagents.

Prioridade: P0 · Status: Em revisão · Depende de: GH-001

- [ ] Origem, revisão e licença registradas em SKILLS.md
- [ ] Em uma sessão nova, as skills e os subagents aparecem
- [ ] A skill start-session funciona do início ao fim

### GH-005: Configurar permissões e hook de proteção

Reforço técnico das autorizações obrigatórias (o que exige confirmação está na D-015).

Prioridade: P0 · Status: Em revisão · Depende de: GH-001

- [ ] Testes do hook passam
- [ ] Em uma sessão nova, uma instalação provoca pergunta
- [ ] Limitações documentadas

### GH-006: Publicar o repositório no GitHub

Primeiro commit, repositório público, remote e primeiro push, com uma autorização para cada passo.

Prioridade: P0 · Status: Concluída · Depende de: GH-001, GH-002, GH-003

- [x] Repositório público criado e sem segredos
- [x] main publicada

### GH-007: Validar o CI no GitHub

Comprovado no primeiro push, em 31/12/2026.

Prioridade: P0 · Status: Concluída · Depende de: GH-006

- [x] Todos os jobs passam no GitHub
- [x] Nenhum deploy é disparado

### GH-008: Proteger a branch main

Ruleset "Proteger main" ativo desde 31/12/2026: exige Pull Request e CI verde e bloqueia force push e exclusão. Falta comprovar na prática.

Prioridade: P0 · Status: Em revisão · Depende de: GH-007

- [x] Regras ativas no GitHub
- [ ] Push direto na main é recusado
- [x] Merge só com o CI verde: no PR #1, bloqueado até o fim das verificações
- [x] Decidido se a aprovação do outro será obrigatória: não (D-013)

### GH-036: Automatizar o versionamento

A aprovação da alteração autoriza o caminho até a main (D-015).

Prioridade: P0 · Status: Em revisão · Depende de: GH-008

- [x] Regras, skills, permissões e hook atualizados, com testes
- [x] Hook pergunta antes de `pnpm exec shadcn add`
- [ ] Em uma sessão nova, uma alteração vai até a main sem confirmação a cada passo

### GH-081: Menos pausas por autorização

Pedida por um dos responsáveis: o Claude ficava parado esperando autorização em tarefas de rotina (D-035).

Prioridade: P1 · Status: Em revisão · Depende de: GH-005

- [x] Origem dos pedidos levantada no histórico de um computador
- [x] `git checkout` e `npx` recusados com a alternativa
- [x] Brechas fechadas: variáveis do computador, `playwright install`, mover por cima e scripts de publicação
- [x] Nenhuma decisão ficou mais fraca, comparando as regras antiga e nova
- [ ] Trecho com as liberações aplicado à mão por um dos responsáveis
- [ ] Conferido em uma sessão nova nos dois computadores

### GH-082: Fim da campanha pela conquista

Finalizado passa a ser quem ganhou a conquista que encerra a campanha, e não quem tem 100% (D-036).

Prioridade: P1 · Status: Em revisão · Depende de: GH-064

- [x] Conquista do fim reconhecida pela descrição; na dúvida, o jogo fica sem classificação
- [x] O estado escolhido pela pessoa vale mais, salvo se for anterior ao fim da campanha
- [x] Biblioteca, filtros, página do jogo e Retomar usam a mesma regra
- [x] Migration `0010` aplicada no banco remoto, com autorização
- [ ] Conferido com as contas reais

### GH-083: Família, Jogos Bestas e família na Biblioteca

Prioridade: P1 · Status: Em revisão · Depende de: GH-067, GH-071

- [x] Gêneros e jogos em comum, próximos da família e jogos bons para comprar
- [x] Só entra em compras o que a Steam marca como compatível com a Família Steam
- [x] Jogos Bestas em área própria da página Família, fora das outras recomendações
- [x] Lista da família dentro da Biblioteca: membros, números, cópias, donos, filtros, ordem e não compartilhados
- [x] Links antigos da lista da família abrem o mesmo filtro na Biblioteca
- [x] Um membro não vê horas, datas nem sessões de outro (D-037)
- [ ] Conferido com a família real

### GH-084: Visão geral como central

Prioridade: P1 · Status: Em revisão · Depende de: GH-082

- [x] Último jogo jogado, mesmo terminado ou aberto sem o coletor
- [x] Retomar sem os que já chegaram ao fim da campanha
- [x] Recomendações a partir do que a pessoa zerou
- [x] Últimas sessões e ofertas, com caminho para o Histórico e a Loja
- [ ] Conferida com as contas reais

### GH-085: Loja, rankings e acertos da interface

Prioridade: P1 · Status: Em revisão · Depende de: GH-080

- [x] Fileira "Mais jogados" e posição numerada em "Em alta na Steam"
- [x] Trocar de destaque não deixa o espaço vazio, e a escolha continua ao voltar
- [x] Abrir uma prévia não move o nome e o preço das vizinhas
- [ ] Conferida em um celular real

### GH-086: Histórico enxuto

Prioridade: P1 · Status: Em revisão · Depende de: GH-084

- [x] Cada informação aparece uma vez: sem "Jogados recentemente", que repetia a lista
- [x] Só o mês mais recente começa aberto; todas as sessões continuam ao alcance
- [x] Um jogo por linha em cada dia; horário e origem de cada sessão ficam na página do jogo
- [ ] Conferido com as contas reais

### GH-087: Início como vitrine das outras abas

Prioridade: P1 · Status: Em revisão · Depende de: GH-083, GH-084, GH-086

A "Visão geral" passa a se chamar "Início" e leva às outras abas. Substitui a organização da GH-084.

- [x] Destaque principal: continuar o último jogo. Se já foi zerado, jogos parecidos e o caminho da Loja
- [x] Topo dividido ao meio com os lançamentos da Loja, que têm trailer; dois jogos embaixo de cada lado e mais dois nas setas
- [x] Família: jogos bons para comprar e os que ela tem e ninguém jogou
- [x] Biblioteca: jogos para retomar. Histórico: horas de 30 dias e últimos jogos, cada um uma vez
- [x] Sugestões pelo que a pessoa zerou passam para a Loja
- [x] Saem ofertas, favoritos e descobrir, que já existem na Loja e no filtro da Biblioteca
- [ ] Conferido com as contas reais
- [ ] `popular`, em `/api/discover`, ficou sem uso na tela: tirar do servidor em outra mudança

### GH-088: Estado do jogo pelo botão direito

Prioridade: P1 · Status: Em revisão · Depende de: GH-083

Na Biblioteca e no Início, o estado só ocupa espaço quando existe.

- [x] Jogo sem estado não mostra nada; o botão direito, a tecla de menu ou o dedo parado abre as opções
- [x] Jogo com estado ganha uma faixa no pé da capa, com ícone e cor próprios
- [x] A prévia do Início fecha quando o menu abre
- [x] Página do jogo continua com a lista visível
- [x] Falha ao guardar desfaz e avisa
- [ ] Conferido em um celular de verdade

### GH-089: Só jogos no Histórico

Prioridade: P1 · Status: Em revisão · Depende de: GH-086

Programas da Steam, como Soundpad e Wallpaper Engine, não são jogos e não entram nas contas.

- [x] Fora das sessões, dos números e dos mais jogados do Histórico, e das instalações recentes
- [x] Nada é apagado: continuam no filtro "Programas" da Biblioteca e na página deles
- [x] Publicado e conferido com uma conta real
- [ ] Conferido com a conta do outro colaborador

### GH-090: Reconhecer mais campanhas terminadas

Prioridade: P1 · Status: Em revisão · Depende de: GH-082

Horizon, Spider-Man e outros descrevem a cena final sem dizer que é o fim, e a regra do texto não os via (D-038).

- [x] Lista conferida com 24 jogos, somada à regra do texto
- [x] "Play a complete game" e assistir aos créditos não contam mais
- [x] Comparado com as conquistas de uma conta real: de 5 para 13 jogos, sem o Rocket League
- [x] Publicado, com a migration `0011`
- [ ] Conferido no site depois da nova leitura

### GH-091: Mais provas de que o jogo acabou

Prioridade: P1 · Status: Em revisão · Depende de: GH-090

Alguns jogos só dizem que acabaram no nome interno da conquista, ou não dizem nunca (D-039).

- [x] Nome interno da conquista, como `FINISH_GAME`, e 100% das conquistas contam como prova
- [x] Os 100% ficam guardados: uma DLC com conquistas novas não desfaz
- [x] "Você zerou?" na Biblioteca e na página do jogo, quando há só pistas
- [x] Filtro "Campanha" (zerado, falta terminar, sem confirmação) e selo de 100% na capa
- [x] Comparado com as conquistas de uma conta real: de 13 para 17 jogos, e 4 perguntas
- [x] Publicado, com a migration `0012`
- [ ] Conferido no site depois da nova leitura

### GH-092: Escolher quem vai jogar em família

Prioridade: P1 · Status: Em revisão · Depende de: GH-083

Seção "Para jogar juntos" na página Família: escolhe as pessoas e diz se há cópia para cada uma.

- [x] Usa as formas de jogar que a loja informa: on-line, mesma tela e Remote Play Together
- [x] Diz se há cópia para cada um, se uma basta ou se falta uma
- [x] O grupo escolhido fica no endereço, e não sobra menos de duas pessoas
- [x] Jogo sem essa informação não é sugerido, e a página diz quantos faltam
- [x] Publicado, com a migration `0013`
- [ ] Conferido com a família real

### GH-095: Biblioteca e Início mais rápidos

Prioridade: P1 · Status: Em revisão · Depende de: GH-087

- [x] A Biblioteca abre sem baixar as sessões: usa o resumo que o servidor já manda
- [x] O destaque do Início não espera mais a loja da Steam
- [x] Histórico inteiro em páginas de 500 sessões, e não de 50
- [x] Ao voltar para a aba, as sessões novas aparecem sem recarregar
- [x] Os finais de campanha são lidos também com a Biblioteca aberta, e não só pela tarefa do servidor
- [x] Publicado
- [ ] Processamento de `/api/sessions` medido na Cloudflare

### GH-096: Aviso do coletor, volta à Biblioteca e entrada

Prioridade: P1 · Status: Em revisão · Depende de: GH-095

- [x] Início e Histórico avisam quando a Steam viu um jogo depois do último contato do coletor, há mais de 6 horas
- [x] Fechar o aviso vale para aquele silêncio; se o coletor voltar e parar de novo, avisa outra vez
- [x] Voltar da página de um jogo mantém filtros, capas abertas e altura da página
- [x] A entrada se renova com o uso (D-041), e o Histórico diz quando ela venceu
- [x] Publicado
- [ ] Conferido com contas reais

### GH-099: Uso no celular e telas de erro

Prioridade: P1 · Status: Em revisão · Depende de: GH-095

- [x] As seis páginas ficam em uma barra embaixo, com os avisos ao lado de Desejos; Computadores, Configurações e Sair continuam no menu
- [x] No toque, a capa da Loja abre a prévia, com trailer, preço, lista de desejos e o botão da Steam
- [x] Botões de "Você zerou?" do tamanho do dedo
- [x] Endereço errado e página quebrada explicam o que fazer, em português
- [x] A falha vai para o registro do servidor sem dizer de quem é
- [x] Publicado
- [ ] Conferido em um celular de verdade

### GH-097: Lista de desejos da família

Prioridade: P1 · Status: Em revisão · Depende de: GH-067, GH-070

Na página Família, as listas de desejos da Steam de quem usa o site, juntas.

- [x] Só entra o que cada um deixa público na Steam, e só para membros da mesma família
- [x] Separa o que mais de uma pessoa quer, o que a família já tem, as promoções e o resto
- [x] Diz se a Steam deixa compartilhar o jogo na família
- [x] Lista vazia ou fechada, pessoa fora do site e falha da Steam têm aviso próprio
- [x] Publicado, com a migration `0014`
- [ ] Conferido com as contas reais

### GH-098: Novidades dos jogos da pessoa

Prioridade: P2 · Status: Em revisão · Depende de: GH-084

No Início, os últimos anúncios dos jogos que a pessoa está jogando.

- [x] Jogos dos últimos dois meses, em andamento ou pausados, até 20; abandonado e programa não entram
- [x] Só anúncios do próprio estúdio, com no máximo dois por jogo e sem pedidos de voto
- [x] Separa atualização de anúncio quando o estúdio marca
- [x] Uma falha não derruba o Início nem apaga o que já foi lido
- [x] Publicado, com a migration `0014`
- [ ] Conferido com uma conta real

### GH-100: Lista de desejos própria, com preços e avisos

Prioridade: P1 · Status: Em revisão · Depende de: GH-070, GH-097

Página Desejos, com a lista de cada pessoa guardada no site.

- [x] Menu do botão direito em todo jogo do site, com adicionar, remover, detalhes e Steam; no toque, botão de opções. Falha desfaz a marca e avisa
- [x] Confirmação no canto da tela ao adicionar, com atalho para a lista e Desfazer
- [x] Busca por nome na Loja e página para jogo que a pessoa não tem
- [x] Preço, desconto, menor preço visto pelo site, loja, data de adição e hora da leitura
- [x] Aviso automático quando um jogo da lista entra em promoção, um por promoção, até a pessoa marcar como lido
- [x] O histórico de avisos continua depois que o jogo sai da lista
- [x] Ordem, filtros e remoção de vários jogos
- [x] Jogo comprado fica marcado ou sai sozinho, conforme a preferência; emprestado pela família não conta como comprado
- [x] A família só vê a lista de quem aceitar
- [x] Cópia da lista da Steam, quando ela está aberta; nada é alterado na Steam
- [x] Publicado, com a migration `0015`
- [ ] Conferido com uma conta real e uma lista aberta na Steam

### GH-101: Página Família mais curta

Prioridade: P1 · Status: Em revisão · Depende de: GH-097, GH-100

- [x] Visão geral, Jogos em comum, Para jogar juntos, Próximas compras e Jogos Bestas, nessa ordem
- [x] Cada bloco mostra uma linha de capas; o resto abre a pedido
- [x] Para jogar juntos separa o que a família já tem, o que pede mais cópias, o que comprar e o que dá para revezar
- [x] Próximas compras junta desejos e sugestões num lugar só, com preço, desconto e cópias necessárias
- [x] O mesmo jogo não aparece duas vezes nas compras
- [x] Publicado
- [ ] Conferido com as contas reais

### GH-009: Validar no segundo computador

Convidar o segundo colaborador, clonar e seguir somente o README. Não bloqueia as pesquisas da Fase 1.

Prioridade: P0 · Status: Em revisão · Depende de: GH-006

- [x] Segundo colaborador convidado
- [x] Aplicação e testes rodam
- [x] Superpowers instalado
- [ ] Claude Code explica o projeto e recomenda a próxima tarefa sem o prompt inicial
- [x] Dúvidas encontradas viraram correções no README

## Fase 1: Discovery Steam

### GH-010: Investigar autenticação Steam

Como o usuário prova que é dono da conta e como isso se combina com o Supabase Auth.

Prioridade: P0 · Status: Concluída · Depende de: GH-006

- [x] Fluxo oficial documentado com fonte
- [x] Compatibilidade com Supabase avaliada
- [x] Riscos e alternativa registrados

### GH-011: Investigar biblioteca e horas jogadas

Jogos possuídos, nunca jogados, recentes e tempo de jogo.

Prioridade: P0 · Status: Concluída · Depende de: GH-006

- [x] Endpoints, campos e limites documentados
- [x] Efeito do perfil privado documentado
- [x] Jogos gratuitos e da família considerados

### GH-012: Investigar conquistas

Conquistas por jogo, data de desbloqueio e percentual.

Prioridade: P1 · Status: Em revisão · Depende de: GH-011

- [ ] Disponibilidade das datas confirmada: documentada no cliente Steam, falta ver na API web (GH-037)
- [x] Custo em chamadas para uma biblioteca grande estimado

### GH-013: Investigar informações e capas dos jogos

Nome, capa, gêneros e categorias.

Prioridade: P1 · Status: Concluída · Depende de: GH-011

- [x] Fonte oficial ou não oficial identificada
- [x] Condições de uso das imagens registradas

### GH-014: Investigar histórico e sessões

O que é recuperável do passado e o que só existe com coleta contínua.

Prioridade: P1 · Status: Concluída · Depende de: GH-011

- [x] Cada dado classificado conforme SCOPE.md
- [x] Precisão com sincronização diária avaliada

### GH-015: Investigar amigos e família Steam

Lista de amigos, jogos em comum e biblioteca familiar.

Prioridade: P2 · Status: Concluída · Depende de: GH-010

- [x] Viabilidade e privacidade documentadas
- [x] Alternativa manual descrita

### GH-016: Investigar serviço local de sessões

Programa no computador que registre início e fim de jogo. Pode aproveitar a experiência em Delphi.

Prioridade: P3 · Status: Concluída · Depende de: GH-014

- [x] Abordagens comparadas
- [x] Riscos com anti-cheat e privacidade avaliados

### GH-037: Confirmar a API da Steam com uma chave real

Teste das dúvidas listadas em RESEARCH.md, com a chave gravada como segredo na Cloudflare ([como](INFRASTRUCTURE.md#chave-da-steam)). Falta para concluir a GH-024 e a GH-064.

Prioridade: P1 · Status: Pendente · Depende de: GH-011, GH-012

- [x] Campos de datas recebidos de três contas com uma só chave, em 31/12/2026 ([registro](RESEARCH.md#biblioteca-completa-e-página-do-jogo-gh-064))
- [x] Respostas de perfil fechado e de jogos da família registradas
- [x] Conferência pelo código e pelos testes: três falhas nas conquistas corrigidas em 01/01/2027
- [ ] Horas, datas e conquistas comparadas com a Steam por cada responsável ([roteiro](#roteiro-de-conferência-com-a-steam))
- [x] Resposta do Steam Replay, aberto e fechado, [registrada](RESEARCH.md#steam-replay)
- [ ] RESEARCH.md atualizado, sem chave, SteamID ou dados pessoais

#### Roteiro de conferência com a Steam

Cada responsável, na própria conta. Não registre aqui jogos, horas nem contas: só se bateu ou o que diferiu.

1. **Horas e datas (GH-037, GH-064):** escolha três jogos: um recente, um antigo e um nunca aberto. Compare "Total na Steam" e "Última vez" da página do jogo no site com a página do jogo no aplicativo da Steam. A Steam mostra horas com uma casa decimal: 12,5 horas são 12 h 30 min. A leitura é feita de hora em hora.
2. **Conquistas (GH-037, GH-064):** em dois desses jogos, compare o total, as desbloqueadas e a data da mais recente na aba Conquistas com as da Steam.
3. **Família (GH-067):** na aba Família, compare os membros com os da Steam (nome da conta, no canto superior direito, "Detalhes da conta", gerenciamento da família). Depois confira três jogos: um de outro membro, um com mais de uma cópia e um não compartilhado. O total pode diferir: o site deixa de fora jogos gratuitos e programas.
4. **Sugestões (GH-071):** só quem ainda não conferiu. Abra a Loja e veja se as sugestões combinam e se nenhuma já é sua ou da família.

### GH-038: Investigar arquitetura desktop ou híbrida

O que os arquivos locais da Steam oferecem e se vale ter um programa no computador. Resultado: arquitetura híbrida (D-016).

Prioridade: P1 · Status: Concluída · Depende de: GH-014, GH-016

- [x] Arquivos locais examinados, sem credenciais nem dados pessoais publicados
- [x] Recuperação de sessões anteriores medida contra o tempo oficial
- [x] Projetos existentes, Delphi e sincronização avaliados
- [x] Arquiteturas web, desktop e híbrida comparadas

## Primeira etapa: do jogo ao site

Fluxo completo: jogar, registrar e ver no site, sem ação manual. Executar nesta ordem.

### GH-039: Preparar o repositório para web, API e coletor

Pastas, build estático, CI do coletor e limpeza do que era de Vercel e Supabase.

Prioridade: P0 · Status: Concluída · Depende de: nenhuma

- [x] Site gera arquivos estáticos e os testes atuais passam
- [x] CI compila e testa o coletor no Windows
- [x] Hook reconhece os comandos da Cloudflare e do .NET
- [x] vercel.json, pasta supabase e as duas skills do Supabase removidos

### GH-040: Criar o banco D1 e a base da API

Tabelas, migrations e estrutura da API, tudo local.

Prioridade: P0 · Status: Concluída · Depende de: GH-039

- [x] Migrations aplicadas em um banco local
- [x] Testes comprovam que um usuário não lê nem grava dados do outro
- [x] Entrada inválida é recusada

### GH-022: Entrar com a Steam

OpenID da Steam, lista de pessoas permitidas e sessão por cookie seguro.

Prioridade: P0 · Status: Concluída · Depende de: GH-040

- [x] Resposta forjada, repetida ou de outro endereço é recusada, com teste
- [x] Quem está fora da lista não entra
- [x] Sair encerra a sessão

### GH-026: Publicar na Cloudflare

Primeiro deploy, com um banco de produção.

Prioridade: P0 · Status: Concluída · Depende de: GH-022

- [x] Site abre no endereço workers.dev
- [x] Entrar com a Steam funciona a partir da Cloudflare
- [x] Processamento medido dentro dos 10 ms
- [x] Push não dispara deploy

### GH-041: Parear o coletor com a conta

O coletor abre o navegador e a pessoa confirma.

Prioridade: P0 · Status: Concluída · Depende de: GH-022

- [x] Código expira e só serve uma vez
- [x] Token guardado cifrado no Windows e só como hash no servidor
- [x] Computador pode ser revogado no site

### GH-042: Recuperar o histórico local da Steam

Encontrar a Steam e reconstruir sessões do gameprocess_log.

Prioridade: P0 · Status: Concluída · Depende de: GH-039

- [x] Instalação encontrada pelo registro do Windows
- [x] Sessões atribuídas à conta certa; as de outras contas são descartadas
- [x] Programas auxiliares filtrados
- [x] Testes com registros fictícios: reinício, corte, meia-noite e linhas inválidas

### GH-043: Acompanhar novas sessões em segundo plano

Ícone na bandeja, início com o Windows e SQLite local.

Prioridade: P0 · Status: Concluída · Depende de: GH-042

- [x] Nova sessão registrada após fechar um jogo real
- [x] Continua de onde parou depois de reiniciar
- [x] Não exige administrador; consumo medido e registrado

### GH-044: Sincronizar sem duplicar

Envio em lotes, com fila local e novas tentativas.

Prioridade: P0 · Status: Concluída · Depende de: GH-041, GH-043

- [x] Sem internet, nada se perde e o envio retoma sozinho
- [x] Reenviar o mesmo lote não duplica
- [x] Só os campos previstos saem do computador, com teste

### GH-045: Mostrar o histórico de sessões no site

Lista por dia, com jogo, horários, duração e origem.

Prioridade: P0 · Status: Concluída · Depende de: GH-040, GH-022

- [x] Funciona em celular e desktop
- [x] Estados de carregando, vazio e erro
- [x] Fim aproximado identificado

### GH-047: Aplicar a identidade do Pragas Club

Emblema, rato e cores do clube no lugar do besouro.

Prioridade: P1 · Status: Concluída · Depende de: GH-045

- [x] Emblema na entrada; rato no cabeçalho, no ícone do site e no do coletor
- [x] Paleta do emblema em todas as telas, conferida em celular e desktop

### GH-046: Validar a primeira versão de ponta a ponta

Uso real pelos dois.

Prioridade: P0 · Status: Em revisão · Depende de: GH-026, GH-044, GH-045

- [x] Histórico real aparece no site e confere com o registro local
- [x] Sessão nova aparece sem ação manual
- [x] Coletor instalado no segundo computador pelo README

## Segunda etapa: evolução da coleta local

Só arquivos do computador. A consulta à API da Steam (GH-037 e GH-024) segue em paralelo, com o contrato da [D-022](DECISIONS.md).

### GH-048: Criar o banco e a API dos dados locais

Tabelas e rotas novas, sem mudar as existentes.

Prioridade: P0 · Status: Concluída · Depende de: GH-044

- [x] Cada informação guarda a origem; nada é somado entre origens
- [x] Reenviar ou reconectar não duplica
- [x] Dados isolados por pessoa, com teste
- [x] Migration aplicada e API publicada

### GH-049: Coletar jogos instalados, horas e movimentações

Prioridade: P0 · Status: Concluída · Depende de: GH-048

- [x] Jogos de todas as bibliotecas; disco desconectado não vira desinstalação
- [x] Instalações e desinstalações com data, sem contar download cancelado
- [x] Horas e última vez jogado só da conta conectada
- [x] Conferido no site publicado, com os dados reais

### GH-050: Coletar uso da família e itens da Oficina

Prioridade: P1 · Status: Concluída · Depende de: GH-048

- [x] Só conta como da família quando a licença usada é de outra pessoa
- [x] Item instalado nunca é apresentado como usado
- [x] Itens assinados por outra conta do computador não são enviados
- [x] Conferido no site publicado, com os dados reais

### GH-051: Tornar o coletor mais resistente a falhas

Prioridade: P0 · Status: Concluída · Depende de: GH-044

- [x] Menu mostra problema, último envio, pendências e versão
- [x] Um registro recusado não trava os outros
- [x] Banco local danificado é recuperado da cópia diária
- [x] Atualização interrompida não deixa o coletor sem funcionar
- [x] Atualização da versão 0.1.0 conferida em um computador real

### GH-052: Mostrar os dados do computador no site

Página simples, com a origem de cada dado. A biblioteca completa é a GH-024.

Prioridade: P1 · Status: Concluída · Depende de: GH-048

- [x] Tempo da Steam e tempo medido pelo coletor aparecem separados
- [x] Funciona em celular e desktop, com carregando, vazio e erro
- [x] Conferido no site publicado, com os dados reais

### GH-053: Registrar sessões a partir de 10 segundos

Antes, sessões com menos de 1 minuto eram descartadas. Vale para sessões novas: as curtas já lidas não voltam.

Prioridade: P1 · Status: Concluída · Depende de: GH-043

- [x] Sessão de 10 segundos ou mais é guardada; abaixo disso, não
- [x] Sessão curta real aparece no site com a versão nova do coletor

### GH-054: Buscar as capas que faltam em lote

Antes, cada jogo era uma consulta à loja da Steam, com no máximo 3 por envio e 15 por dia. Agora uma só consulta traz até 50. As imagens continuam vindo do endereço da Steam, sem cópia.

Prioridade: P1 · Status: Concluída · Depende de: GH-013

- [x] Uma consulta completa nome e capa de todos os jogos pendentes de um envio
- [x] Jogo sem página na loja continua com o ícone e não impede os outros
- [x] Capas aparecem no site publicado

### GH-055: Liberar pessoas pela página Configurações

Cadastrar o SteamID no site, sem comando nem acesso à Cloudflare.

Prioridade: P1 · Status: Em revisão · Depende de: GH-022

- [x] Aceita SteamID ou link do perfil e confirma na Steam que ele existe
- [x] Só os responsáveis liberam e removem; remover corta site e coletor na hora
- [x] Funciona em celular e desktop
- [x] Migration `0003_allowed_people.sql` aplicada e site publicado
- [ ] Pessoa real liberada pelo site

### GH-056: Criar a identidade visual e refazer as telas

Menu lateral, visão geral com indicadores e gráficos, histórico e biblioteca com capas. As regras estão em [DESIGN.md](DESIGN.md).

Prioridade: P1 · Status: Concluída · Depende de: GH-052

- [x] Todas as funções anteriores continuam disponíveis
- [x] Só dados reais, sem mudar a API, o coletor ou a integração com a Steam
- [x] Conferido com capturas em celular, tablet, desktop e monitor largo
- [x] Layout aprovado
- [x] Publicado

### GH-057: Transformar a visão geral em uma home gamer

Visão geral: o que jogar, continuar e descobrir. Histórico: o que joguei e quanto tempo. Biblioteca: todos os jogos e seus estados.

Prioridade: P1 · Status: Concluída · Depende de: GH-056

- [x] Visão geral com continuar jogando, retomar, recomendações, favoritos e descobrir
- [x] Números, gráfico, filtros, mais jogados e recentes no histórico
- [x] Biblioteca com todos os jogos, busca, filtro, favorito e estado, sem perder o que já mostrava
- [x] Só dados reais, conferidos em celular, tablet, desktop e monitor largo
- [x] Migration `0004_user_games.sql` aplicada e site publicado

### GH-058: Listar os jogos e abrir a página de cada um

A aba Jogos substitui a Biblioteca e mantém favorito, estado e jogar. As seções de instalados, tempo e família viraram filtros e dados na página de cada jogo. Cada jogo tem uma página só com os dados dele, aberta pela lista, pela visão geral, pelo histórico e pelas instalações.

Prioridade: P1 · Status: Concluída · Depende de: GH-057

- [x] Lista com busca, filtros, estado e ordem, que se mantêm ao voltar
- [x] Página do jogo com total, sessões, gráfico, instalação, Oficina, família, favorito e estado
- [x] Dado desconhecido aparece como não informado, e as origens não se somam
- [x] Funciona em celular e desktop
- [x] Publicado

Jogos comprados e nunca abertos chegam com a GH-064.

### GH-059: Mudar para a conta da Cloudflare do projeto

Os dois responsáveis passam a poder publicar, com o mesmo login (D-026).

Prioridade: P1 · Status: Em revisão · Depende de: GH-058

- [x] Dados idênticos nas duas contas, sem gravação simultânea
- [x] Site publicado no endereço novo e o antigo levando a ele
- [x] Coletor 0.2.2 lançado e enviando para a conta nova, no primeiro computador
- [ ] Coletor 0.2.2 no segundo computador
- [ ] Segundo responsável com o login feito e um deploy publicado por ele
- [ ] Worker e banco antigos excluídos, com autorização

### GH-060: Menu no topo e fileiras com setas

Pedido de um dos responsáveis: trocar o menu lateral por um horizontal e a barra de rolagem das recomendações por setas, como na loja da Steam.

Prioridade: P1 · Status: Concluída · Depende de: GH-059

- [x] Menu horizontal fixo no topo, com versão para celular
- [x] Fileiras com setas, marcadores de página, teclado e toque
- [x] Conferido em 390, 820, 1440 e 1920 px
- [x] Site publicado em 31/12/2026

### GH-061: Acabamento da interface

Resposta ao clique, destaque nas capas e abertura do menu do celular, com a skill `emil-design-eng`.

Prioridade: P2 · Status: Concluída · Depende de: GH-060

- [x] Botões e setas respondem ao clique
- [x] Capa clicável ganha contorno com o mouse, sem ser cortada
- [x] Menu do celular entra e sai com movimento curto
- [x] Sem movimento para quem prefere menos animação
- [x] Site publicado em 31/12/2026

### GH-062: Vitrine na visão geral

Pedido de um dos responsáveis: com o mouse em cima, a capa se expande e mostra trailer, gêneros e sinopse.

Prioridade: P1 · Status: Concluída · Depende de: GH-061

- [x] Capa expandida com trailer curto, estúdio, ano, gêneros, sinopse e avaliação da loja
- [x] Destaque com gêneros e sinopse, também no celular
- [x] Jogo sem trailer ou fora da loja continua utilizável
- [x] Conferido com jogos reais em 820, 1440 e 1920 px, e o destaque em 390 px
- [x] Site publicado em 31/12/2026

### GH-063: Site em monitores maiores que o Full HD

Pedido de um dos responsáveis: no Quad HD sobrava muito espaço vazio nas laterais.

Prioridade: P1 · Status: Concluída · Depende de: GH-062

- [x] Margens iguais do Full HD ao 4K; o espaço a mais vai para o conteúdo
- [x] Mais capas por fileira e destaque com o texto ao lado do banner
- [x] Conferido em 1920, 2560, 3440 e 3840 px, sem mudar o Full HD
- [x] Site publicado em 31/12/2026

### GH-064: Ler a biblioteca completa da conta Steam

A aba Jogos vira Biblioteca, com todos os jogos da conta, e a página do jogo ganha abas de resumo, conquistas, sessões e loja (D-029).

Prioridade: P0 · Status: Em revisão · Depende de: GH-058

- [x] Todos os jogos da conta, inclusive nunca jogados e gratuitos já jogados, sem duplicar nem somar horas
- [x] Jogos da família ou só do computador continuam, sem serem apresentados como próprios
- [x] Filtros por situação, estado, gênero, horas, conquistas e origem; links antigos funcionam
- [x] Conquistas com data e raridade; o que a Steam não informa não vira zero
- [x] Leitura periódica, por botão e sob demanda, preservando os dados em caso de falha
- [x] Chave só no servidor e dados isolados por pessoa, com teste
- [x] Chave cadastrada, migration `0005_steam_library.sql` aplicada e site publicado em 31/12/2026
- [ ] Horas, datas e conquistas conferidas com as duas contas reais (GH-037)

### GH-065: Acertos da Biblioteca com contas reais

Pedido de um dos responsáveis ao ver a Biblioteca publicada, mais o que as contas reais mostraram.

Prioridade: P1 · Status: Concluída · Depende de: GH-064

- [x] Conquistas saem dos indicadores e viram um texto discreto à direita
- [x] Capa sempre apresentável: tenta outro endereço, depois a horizontal sobre fundo desfocado, depois o nome
- [x] Jogo recusado pela Steam não é mais tratado como perfil fechado e não trava a fila
- [x] Capas dos jogos recentes chegam primeiro, sem passar do limite de processamento
- [x] Site publicado em 31/12/2026

### GH-066: Leitura automática e aplicativos sem nome

Pedido de um dos responsáveis: tirar o botão Atualizar e explicar itens como "Jogo 480".

Prioridade: P1 · Status: Em revisão · Depende de: GH-065

- [x] Sem botão: lê ao abrir a Biblioteca ou voltar a ela depois de dez minutos, e de hora em hora no servidor
- [x] Aplicativos internos da Steam com nome e só no filtro Programas
- [x] Jogos encerrados e uma demo com nome
- [x] Biblioteca, conquistas e loja em pedidos separados e menores, para caber em 10 ms
- [x] Processamento medido em produção: até 8 ms, dos 10 ms permitidos
- [x] Migration `0006_internal_apps.sql` aplicada e site publicado em 31/12/2026
- [ ] Descobrir o nome dos jogos 704580, 2757800, 3424520 e 4747510, vistos em outra conta

### GH-067: Mostrar os jogos da Família Steam

Mostrar o que a família compartilha, mesmo nunca instalado nem jogado, na Biblioteca e em uma aba própria (D-031). [Pesquisa e validação](RESEARCH.md#família-steam-pela-api-interna-gh-067).

Prioridade: P1 · Status: Em revisão · Depende de: GH-064

- [x] API interna validada com uma conta real: membros, donos, cópias, bloqueios e horas
- [x] Entrada por QR Code no coletor 0.3.0, sessão cifrada só no computador e renovação automática
- [x] Migration `0008_steam_family.sql` e `GET /api/family`, com isolamento entre famílias testado
- [x] Biblioteca junta próprio e compartilhado pelo número do jogo, sem somar horas nem perder favorito e estado
- [x] Aba Família: membros, números, busca, filtros e ordenação; donos e cópias também na página do jogo
- [x] Migration `0008` aplicada, site publicado e coletor 0.3.0 lançado em 31/12/2026
- [x] Conferido de ponta a ponta com a conta real em 31/12/2026: 6 membros, 303 jogos, até 5 ms por envio e 4 ms na aba
- [ ] Comparação com a tela da Steam

### GH-068: Painel de filtros e jogos fora da conta

Pedido de um dos responsáveis: filtros da Biblioteca em um painel, como na Steam, e retirada dos jogos que não estão mais na conta dele (D-030).

Prioridade: P1 · Status: Concluída · Depende de: GH-064

- [x] Botão ao lado da busca abre o painel; fora dele aparece só o que está em uso
- [x] Várias opções por categoria, combinadas entre si e com a busca; limpar tudo; links antigos funcionam
- [x] Jogo removido não volta pelo coletor nem pela leitura da conta, com teste
- [x] Lista do que será removido aprovada pela pessoa
- [x] Migration `0007_removed_games.sql` aplicada, remoção feita com cópia de segurança e site publicado em 31/12/2026
- [x] Conferido com a conta real que nada volta depois de o coletor e a conta sincronizarem

### GH-069: Acelerar as imagens

Prioridade: P1 · Status: Concluída · Depende de: GH-064

- [x] Desempenho medido antes e depois ([resultados](RESEARCH.md#desempenho-das-imagens-gh-069))
- [x] Conta, jogos e conexão com as imagens pedidos junto com a página, e não um depois do outro
- [x] Banner da visão geral sem esperar a loja; no celular, uma imagem menor
- [x] Miniaturas pequenas baixam a versão de 292 px
- [x] Imagem que falha não é pedida de novo na mesma visita; ícone de conquista ganhou alternativa
- [x] Site publicado em 31/12/2026

### GH-070: Loja, dados públicos da Steam

Primeira de quatro etapas da aba Loja (D-032), pedida por um dos responsáveis: uma vitrine diferente para cada pessoa.

Prioridade: P1 · Status: Em revisão · Depende de: GH-064

- [x] Ofertas, em alta e mais vendidos em `GET /api/shop/deals`, `/new` e `/top`, com preço em reais
- [x] Busca por gêneros em `GET /api/shop/search`
- [x] Listas renovadas aos poucos pela tarefa periódica e por quem abre a página
- [x] Steam fora do ar não apaga o que já foi lido
- [x] Conferido com a loja real, em servidor local
- [x] Processamento medido na Cloudflare: até 4 ms, também na tarefa periódica

### GH-071: Loja, cálculo da recomendação pessoal

Prioridade: P1 · Status: Em revisão · Depende de: GH-070

- [x] Equilíbrio entre o momento atual e o histórico, com testes de perfis fictícios
- [x] Sem jogos que a pessoa já conhece, abandonou, removeu ou que a família já compartilha
- [x] Com poucos dados, nada é apresentado como pessoal
- [x] Conferido com a conta real de um dos responsáveis, em 31/12/2026: as sugestões combinam
- [ ] Conferido com a conta real do outro

### GH-072: Loja, página

Prioridade: P1 · Status: Em revisão · Depende de: GH-071

- [x] Item no menu, seções, preços e descontos
- [x] Falha de uma seção não derruba as outras
- [x] Conferida de 390 a 2560 px e só com o teclado

### GH-073: Loja, banners e descobertas

Prioridade: P1 · Status: Em revisão · Depende de: GH-072

- [x] Banners escolhidos sozinhos, cada um com o motivo real
- [x] Espaço para jogos fora dos gêneros principais
- [x] Site publicado em 31/12/2026
- [ ] Conferido com conta real

### GH-075: Loja, prévia com trailer em todas as seções

Mesma prévia da visão geral (`Showcase`), pedida por um dos responsáveis. As fileiras já a usavam; faltavam os mais vendidos e o preço, que ficava coberto.

Prioridade: P1 · Status: Em revisão · Depende de: GH-072

- [x] Prévia em recomendados, ofertas, em alta, descobertas e mais vendidos, com o preço
- [x] Trailer carregado só quando a prévia abre, um por vez, e parado para quem prefere menos movimento
- [x] No toque, a capa continua sendo um link para a Steam
- [x] Site publicado em 31/12/2026

### GH-074: Coletor que se atualiza sozinho

Pedido de um dos responsáveis: não instalar cada versão à mão, e cada tela dizer de qual versão precisa (D-033).

Prioridade: P1 · Status: Em revisão · Depende de: GH-067

- [x] Procura de hora em hora, baixa do GitHub do projeto e confere conteúdo e versão antes de trocar
- [x] Não baixa nem troca durante um jogo; falha não interrompe a coleta nem repete o download no mesmo dia
- [x] "Procurar atualização" no menu do ícone
- [x] Versão de cada computador na página Computadores; tela que depende do coletor diz a versão mínima
- [x] Migration `0009` aplicada, site publicado e coletor 0.4.0 lançado em 31/12/2026
- [x] Download, conferência e troca vistos de ponta a ponta, a pedido da pessoa
- [ ] A mesma troca sem ninguém pedir, pela busca de hora em hora

### GH-076: Aviso de versão nova do site e do coletor

Pedido de um dos responsáveis (D-034).

Prioridade: P1 · Status: Em revisão · Depende de: GH-074

- [x] Aviso discreto e botão próprio para o site e para o coletor
- [x] Confere ao abrir, de tempos em tempos e ao voltar para a aba
- [x] Versões em uso no rodapé
- [x] Botão do site pede a atualização ao coletor 0.5.0
- [x] Site publicado e coletor 0.5.0 lançado em 31/12/2026
- [x] Troca da 0.4.0 para a 0.5.0 vista em um computador real, por "Procurar atualização"
- [x] Consultas ao GitHub limitadas a uma a cada 5 minutos
- [ ] Troca pelo botão do site, na primeira versão depois da 0.5.0

### GH-077: Loja, prévia sem cobrir os vizinhos

Pedida por um dos responsáveis: a prévia flutuava sobre a fileira e escondia os outros jogos.

Prioridade: P1 · Status: Em revisão · Depende de: GH-075

- [x] A capa cresce dentro da fileira e as vizinhas cedem espaço, inteiras e à vista
- [x] Fileira e página não mudam de altura, também nas bordas e na última página
- [x] Mesma prévia em todas as seções; os mais vendidos viraram uma fileira numerada
- [x] Teclado, toque e movimento reduzido conferidos; visão geral sem mudança
- [x] Site publicado em 31/12/2026

### GH-078: Trailer certo em qualquer posição da galeria

Pedida por um dos responsáveis: o Far Cry 3 tem três trailers na Steam e aparecia sem nenhum.

Prioridade: P1 · Status: Em revisão · Depende de: GH-062

- [x] Todos os vídeos da loja são avaliados, dos destaques e da lista `other_trailers`
- [x] Preferência por título: lançamento, oficial, revelação, história e jogabilidade; prêmios, temporadas, atualizações e DLC ficam por último
- [x] Se um vídeo não carregar, o navegador tenta os dois seguintes
- [x] Far Cry 3 conferido com o vídeo real, sem regra só para ele
- [x] Site publicado em 31/12/2026

### GH-079: Loja, trailer nos destaques

Pedida por um dos responsáveis: as fileiras tinham trailer, e os destaques do topo só a imagem parada.

Prioridade: P1 · Status: Em revisão · Depende de: GH-078

- [x] Com o mouse ou o foco nos destaques, o trailer toca no banner, inteiro e sem mudar a altura da página
- [x] Trocar de destaque troca o trailer; sair dali volta à imagem; um vídeo por vez
- [x] Toque e movimento reduzido continuam só com a imagem
- [x] Preços da Loja comparados com a página da Steam: 150 jogos pagos, nenhum zerado
- [x] Site publicado em 31/12/2026

### GH-080: Loja, novo visual dos destaques

Pedida por um dos responsáveis, com uma imagem de referência.

Prioridade: P1 · Status: Em revisão · Depende de: GH-079

- [x] Arte ou trailer à esquerda, informações à direita e preço embaixo; empilhado abaixo de 1280 px
- [x] Desconto como maior destaque do preço, no banner, nas fileiras e nas prévias
- [x] Botão da Steam em roxo sólido, sem contorno, brilho ou sombra
- [x] Miniaturas centralizadas, sem setas; no celular, rolam para o lado
- [x] Descrição do jogo no destaque, sem mudar a altura da página
- [x] Conferido em 390, 820, 1280, 1440, 1920 e 2560 px
- [x] Site publicado em 31/12/2026

## Fase 3: Biblioteca pessoal

Daqui em diante as tarefas são propositalmente amplas e serão detalhadas ao fim da primeira etapa.

### GH-024: Mostrar a biblioteca pessoal

Jogos, informações e horas. Implementada na GH-064; falta conferir com a conta real.

Prioridade: P0 · Status: Em revisão · Depende de: GH-037, GH-046

- [ ] Dados conferem com a Steam
- [x] Perfil privado e biblioteca vazia têm mensagem clara

### GH-025: Registrar o status pessoal dos jogos

Quero jogar, em andamento, finalizado, pausado e abandonado. Feito junto da GH-057, sem esperar a biblioteca completa.

Prioridade: P1 · Status: Concluída · Depende de: GH-024

- [x] Status salvo por usuário
- [x] Origem manual identificada: tabela própria, `user_games`, e texto na biblioteca
- [x] Migration `0004_user_games.sql` aplicada e site publicado

## Fase 4: Diário gamer

### GH-027: Criar a linha do tempo e as sessões

Registros automáticos e manuais em ordem cronológica.

Prioridade: P1 · Status: Pendente · Depende de: GH-046

- [ ] Consulta por dia, semana, mês e ano
- [ ] Origem de cada registro visível

### GH-028: Registrar anotações, avaliações e conquistas

Memórias pessoais e conquistas por período.

Prioridade: P1 · Status: Pendente · Depende de: GH-012, GH-025

- [ ] Anotações privadas por usuário
- [ ] Datas de conquistas conferem com a origem

## Fase 5: Estatísticas

### GH-029: Criar estatísticas pessoais

Horas, jogos, gêneros e atividade por período.

Prioridade: P2 · Status: Pendente · Depende de: GH-027

- [ ] Cálculos cobertos por testes
- [ ] Estimativas identificadas

## Fase 6: Riot Games

### GH-030: Investigar as APIs da Riot

League of Legends e Valorant: chaves, limites, histórico e termos.

Prioridade: P2 · Status: Pendente · Depende de: GH-046

- [ ] Tipo de chave necessário confirmado para cada jogo
- [ ] Decisão de seguir ou não com Valorant registrada

### GH-031: Integrar League of Legends

Partidas, campeões e elo na trajetória pessoal.

Prioridade: P2 · Status: Pendente · Depende de: GH-022, GH-030

- [ ] Escopo definido após GH-030
- [ ] Limites de uso respeitados

### GH-032: Integrar Valorant

Conforme a viabilidade.

Prioridade: P3 · Status: Pendente · Depende de: GH-022, GH-030

- [ ] Escopo definido após GH-030

## Fase 7: Experiências compartilhadas

### GH-033: Criar experiências compartilhadas

Amigos, multiplayer, jogos em comum e família Steam.

Prioridade: P3 · Status: Pendente · Depende de: GH-015, GH-027

- [ ] Só mostra o que cada pessoa permitiu
- [ ] Escopo definido após GH-015

## Fase 8: Retrospectivas e evolução

### GH-034: Criar retrospectivas

Retrospectivas mensais e anuais.

Prioridade: P3 · Status: Pendente · Depende de: GH-029

- [ ] Geradas com dados reais do período
- [ ] Períodos incompletos sinalizados
