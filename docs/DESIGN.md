# Identidade visual

Vale para toda tela do site. As cores e a letra ficam em `src/app/globals.css`; aqui está quando usar cada uma.

## Ideia

O emblema do Pragas Club já tem tudo: preto, grafite do pelo, branco do contorno e o roxo do lenço. A interface usa só isso, e quem dá cor à página são as **capas dos jogos**. O elemento próprio do site é a **faixa de 24 horas**: cada dia é uma linha da meia-noite à meia-noite, com o roxo marcando quando se jogou. Ela fica na página de cada jogo; no Histórico, a lista é curta.

## Cores

Use sempre pelo nome, nunca o valor direto.

| Nome               | Uso                                                                   |
| ------------------ | --------------------------------------------------------------------- |
| `background`       | Fundo das páginas                                                     |
| `sidebar`          | Preto puro do menu do topo                                            |
| `card`             | Grafite, só para o jogo em destaque e formulários                     |
| `secondary`        | Trilhos, capas ausentes e botões secundários                          |
| `primary`          | Ação principal, página atual e opção selecionada                      |
| `brand`            | Roxo do lenço em áreas grandes: entrada e conexão                     |
| `brand-text`       | Roxo claro para letras. `primary` é escuro demais para ler            |
| `shop`             | Só na Loja: roxo mais intenso, no botão da Steam e no selo "Destaque" |
| `shop-vivid`       | Só na Loja: o desconto e a borda da capa escolhida                    |
| `chart-1`          | Toda barra e faixa. Gráfico de uma série usa uma cor só               |
| `muted-foreground` | Texto de apoio                                                        |

O dourado existe só dentro do emblema. Sem degradê, brilho ou sombra colorida.

## Letra

Archivo, uma família só. `type-title` (larga e pesada, como o letreiro do emblema) vai em títulos e números de destaque. O resto usa a largura normal. Números em coluna levam `tabular-nums`. Sem rótulos em maiúsculas.

## Blocos prontos

| Bloco                                        | Onde                                        | Para quê                                                                          |
| -------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------- |
| `AppShell`                                   | `src/features/shell/app-shell.tsx`          | Menu do topo (`top-bar.tsx`) e entrada. Toda página em `src/app/(app)/` já usa    |
| `Page`, `Section`                            | `src/features/shell/page.tsx`               | Título da página e blocos com título, texto e ação                                |
| `Gate`                                       | `src/features/shell/gate.tsx`               | Tela sem menu, com o emblema sobre o roxo                                         |
| `GameCover`                                  | `src/components/game-cover.tsx`             | Capa 460x215, com ícone quando falta                                              |
| `GameLink`                                   | `src/components/game-link.tsx`              | Nome do jogo que abre a página dele. Use sempre que citar um jogo da pessoa       |
| `DayRow`, `HourRuler`                        | `src/features/history/day-row.tsx`          | Faixa de 24 horas e sessões do dia                                                |
| `SessionMonths`                              | `src/features/history/session-months.tsx`   | Sessões de um jogo por mês, com a faixa de 24 horas                               |
| `SessionList`                                | `src/features/history/session-list.tsx`     | Histórico: meses que abrem e fecham, um jogo por linha em cada dia                |
| `PeriodActivity`                             | `src/features/history/period-activity.tsx`  | Indicadores e gráfico das mesmas sessões                                          |
| `ActivityChart`                              | `src/features/history/`                     | Colunas com dica, teclado e tabela para leitor de tela                            |
| `Shelf`, `StoreCard`                         | `src/features/home/shelf.tsx`               | Fileira de capas em páginas, com setas, e jogo da loja                            |
| `Highlights`                                 | `src/features/shop/highlights.tsx`          | Destaques da Loja: arte ou trailer, informações e preço; troca pelas capas        |
| `ShopShelf`                                  | `src/features/shop/shop-shelf.tsx`          | Fileira da Loja: a capa cresce com trailer e detalhes, sem cobrir as outras       |
| `PriceTag`                                   | `src/features/shop/price.tsx`               | Preço, com desconto em destaque. Some quando a Steam não informa                  |
| `PlayTogether`                               | `src/features/family/play-together.tsx`     | Escolha de quem vai jogar e os jogos que dão para esse grupo                      |
| `Purchases`                                  | `src/features/family/purchases.tsx`         | Próximas compras da família: desejos e sugestões, uma vez cada jogo               |
| `Tiles`, `GroupTabs`                         | `src/features/family/tiles.tsx`             | Uma linha de capas com o resto a pedido, e grupos em abas                         |
| `GameMenu`, `MenuButton`                     | `src/features/games/game-menu.tsx`          | Menu do botão direito e botão de opções do toque. Use em todo jogo do site        |
| `WishMark`                                   | `src/features/wishes/wish-mark.tsx`         | Etiqueta "Na lista de desejos" na capa                                            |
| `StoreSearch`                                | `src/features/shop/store-search.tsx`        | Busca de jogos da Steam por nome, na Loja                                         |
| `Notice`                                     | `src/features/version/notice.tsx`           | Aviso no canto da tela: versão nova e preços                                      |
| `GameNews`                                   | `src/features/home/game-news.tsx`           | Anúncios dos jogos que a pessoa está jogando                                      |
| `StoreNews`, `FamilyPicks`, `HistorySummary` | `src/features/home/`                        | Blocos do Início, um por aba, com o botão `GoTo` até ela                          |
| `Halves`, `Continue`, `SimilarTo`            | `src/features/home/`                        | Topo do Início ao meio: último jogo (ou parecidos, se zerado) e novidades da Loja |
| `Similar`                                    | `src/features/shop/similar.tsx`             | Na Loja, parecidos com o que a pessoa zerou ou jogou                              |
| `GroupSections`                              | `src/features/family/group-sections.tsx`    | Página Família: visão geral, jogos em comum e Jogos Bestas                        |
| `LibraryFamily`                              | `src/features/games/library-family.tsx`     | Números e membros da família na Biblioteca; escolher uma pessoa filtra a lista    |
| `SteamLink`                                  | `src/features/shop/steam-link.tsx`          | Botão da Loja que abre o jogo na Steam                                            |
| `Showcase`, `Tags`                           | `src/features/home/showcase.tsx`            | Capa que se expande com o mouse, e gêneros                                        |
| `GameCard`, `GameChoices`                    | `src/features/games/game-card.tsx`          | Jogo da pessoa, com jogar, estado e favorito                                      |
| `NoSessions`, `LoadError`                    | `src/features/history/messages.tsx`         | Tela vazia e erro com nova tentativa                                              |
| `GameBanner`                                 | `src/components/game-banner.tsx`            | Banner largo; no celular ou sem banner, a capa horizontal                         |
| `GameCapsule`                                | `src/components/game-capsule.tsx`           | Capa vertical 600x900, na Biblioteca e na página do jogo; nunca fica vazia        |
| `LibraryCard`                                | `src/features/games/library-card.tsx`       | Jogo na Biblioteca, com progresso das conquistas                                  |
| `StatusBand`, `StatusItems`                  | `src/features/games/game-status.tsx`        | Faixa de estado no pé da capa, e os itens de estado do `GameMenu`                 |
| `Avatar`, `Owners`                           | `src/features/family/owners.tsx`            | Pessoa da família; donos e cópias de um jogo                                      |
| `CollectorNotice`                            | `src/features/account/collector-notice.tsx` | Aviso de que a tela precisa de uma versão do coletor (`src/lib/collector.ts`)     |
| `VersionNotices`, `VersionFooter`            | `src/features/version/notices.tsx`          | Aviso de versão nova, embaixo à direita, e versões no rodapé                      |
| `LibraryFilters`                             | `src/features/games/library-filters.tsx`    | Busca, painel de filtros e filtros em uso                                         |
| `Fact`, `ProgressBar`                        | `src/features/games/`                       | Número em destaque e trilho de progresso                                          |
| `Tabs`                                       | `src/components/ui/tabs.tsx`                | Abas da página do jogo; a aba aberta fica no endereço                             |
| Botões, campos, avisos                       | `src/components/ui/`                        | shadcn/ui, já com as cores do projeto                                             |

Tela nova: crie a página em `src/app/(app)/`, use `Page` e `Section` e inclua o item no menu em `top-bar.tsx`.

## Regras

- **Sem caixa por padrão.** Título, espaço e linha fina separam. `card` só quando o conteúdo é uma peça única.
- **Capa horizontal sempre inteira**, sem texto por cima, a não ser a faixa de estado. Até cerca de 500 px de largura, para não borrar.
- **Menu sempre no topo**, na horizontal. O traço roxo marca a página atual. No celular, as seis páginas ficam em uma barra fixa embaixo, e o resto, atrás de um botão no topo. Menus, filtros e painéis abrem por cima da barra.
- **Fileira sem barra de rolagem.** Cabe um número inteiro de capas, com setas nas margens e marcadores de página. Abaixo de 1024 px, as setas ficam ao lado dos marcadores.
- **Estado do jogo** na Biblioteca e no Início: faixa opaca no pé da capa, com ícone. Roxo para finalizado, roxo claro para quero jogar, branco para em andamento, grafite para pausado e preto para abandonado. Sem estado, nada aparece. Muda pelo botão direito ou segurando o dedo, e a página do jogo sempre tem a lista visível.
- **Imagem da Steam** só por `GameCover`, `GameCapsule` e `GameBanner`: eles trocam a que falha e reservam o espaço. Miniatura de até 146 px usa `small`.
- **Filtros em painel**, atrás de um botão ao lado da busca. Fora dele, só os que estão em uso, cada um com seu botão de tirar. No celular, o painel ocupa a tela abaixo do menu.
- **Banner** (1920x620) no último jogo do Início, nos destaques da Loja e no topo da página do jogo, sem texto por cima. Na página do jogo, a capa vertical pode subir sobre ele.
- **Selo de 100%** na Biblioteca: canto de cima da capa, fundo preto opaco, só com todas as conquistas. Separado do estado: zerar não exige 100%.
- **Cada página responde a uma pergunta.** Início: de um lado, continuar o último jogo ou, se ele já foi zerado, o que jogar depois; do outro, as novidades da Loja, cada um com dois jogos embaixo e mais dois nas setas. Em seguida, Família, Biblioteca (só quando o que retomar não está no topo) e Histórico, com o caminho até cada aba. Histórico: o que joguei e quanto tempo, só com jogos, sem repetir nada e com os meses antigos fechados. Biblioteca: todos os jogos, meus e da família, de quem são e o estado de cada um. Família: o que jogar e comprar juntos. Loja: o que comprar ou experimentar em seguida. Página do jogo: tudo o que sabemos só dele. O Início mostra pouco de cada uma; listas completas, filtros e gráficos ficam na aba.
- **Sugestão pessoal diz o motivo**, com um jogo da própria pessoa. Lista igual para todos avisa que é igual para todos.
- **Jogos Bestas** têm área própria e não entram nas outras recomendações.
- **Posição numerada** só quando a lista é um ranking de verdade.
- **Destaque não troca sozinho.** Só pelas capas embaixo, sem setas e sem mudar a altura da página. O trailer aparece inteiro, à esquerda da divisão inclinada. Toca com o mouse ou o foco ali; depois de um clique em uma capa, continua até a pessoa chegar à seção de baixo.
- **Exceção da Loja** (GH-080): o selo "Destaque" é em maiúsculas, e o roxo é mais intenso que no resto do site. Continua sem degradê, brilho ou sombra colorida.
- **Preço:** o desconto é o que mais chama, em `shop-vivid`. Depois vêm o preço de agora, em branco, o anterior riscado e a validade.
- **Só dados reais.** Número incompleto não aparece: enquanto o histórico não chega inteiro, mostra carregamento ou erro.
- **Desconhecido não é zero.** O que a Steam não informou some ou aparece como "não informado"; falha e perfil fechado dizem o que fazer.
- **Texto diz o que é.** Sem slogan, frase decorativa ou explicação do óbvio.
- **Movimento** só em resposta a uma ação, e desligado para quem prefere menos animação. Botão encolhe para 97% ao clicar (150 ms); painel entra em 250 ms e sai em 200 ms, sempre com `ease-out`. Nomeie as propriedades, nunca `transition-all`. Troca de página não é animada.
- **Capa clicável** ganha contorno claro com o mouse: ponha `group/game` no bloco. Ela nunca aumenta na fileira, para não ser cortada.
- **Prévia da Loja** (`ShopShelf`): a capa cresce para o lado, dentro da fileira, e ocupa duas vagas; as vizinhas à vista encolhem e continuam inteiras. A altura da fileira não muda. No toque, a prévia abre em um painel embaixo (`useTouchPreview`), com o menu do jogo e o botão da Steam.
- **Vitrine** nas fileiras do Início, da Família e dos parecidos da Loja: com o mouse parado, a capa abre uma peça maior por cima, com trailer sem som, gêneros e sinopse. Tudo o que ela mostra é um extra: nenhuma função pode existir só ali, porque no toque ela não abre. Jogos da loja são a exceção: usam o painel de baixo.
- **Largura:** `max-w-page` em toda página e no menu. Até o Full HD, 104rem; acima, cresce com a tela e mantém as margens. Telas grandes usam `3xl` (Quad HD), `4xl` (ultralarga) e `5xl` (4K): ganham mais capas por linha, não capas enormes. Texto corrido continua com até 70 letras por linha.
- Confira em 390, 820, 1440, 1920 e 2560 px de largura, só com o teclado, e com nomes de jogo compridos.
- Contraste mínimo: 4,5 em textos e 3 em barras e contornos.
