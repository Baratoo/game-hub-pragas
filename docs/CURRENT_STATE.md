# Situação atual

Atualizado em 02/01/2027.

## Em que ponto estamos

**Publicado** em 02/01/2027, no site 0.1.104 (GH-095, GH-096 e GH-099, D-041): Biblioteca e Início mais rápidos, aviso de coletor parado, volta ao mesmo lugar da Biblioteca, entrada que se renova com o uso, barra embaixo no celular, prévia da Loja no toque e telas de erro em português. Sem migration. Falta conferir com contas reais e em um celular de verdade, e medir `/api/sessions` na Cloudflare, que passou a mandar 500 sessões por pedido.

**Publicado** em 02/01/2027, no site 0.1.104, com a migration `0015` aplicada (GH-100 e GH-101, D-042): página Desejos, com lista própria, preços, menor preço visto e aviso automático de promoção. O jogo entra e sai pelo menu do botão direito, igual em todo o site. A página Família foi reorganizada em cinco blocos (GH-101). Falta conferir com contas reais, com uma lista aberta na Steam e medir o processamento na Cloudflare.

**Publicado** em 02/01/2027, no site 0.1.104, com a migration `0014` aplicada (GH-097 e GH-098, D-040): lista de desejos da família e novidades dos jogos no Início. Falta conferir com contas reais. A D-040 espera a confirmação dos dois.

**Publicado** em 01/01/2027, no site 0.1.99 (GH-087): no Início, as novidades da Loja ficam no lugar ao favoritar ou marcar um jogo. Sem migration. Falta conferir com uma conta real.

**Publicado** em 01/01/2027, no site 0.1.97, com a migration `0013` aplicada (GH-037 e GH-092): três correções na leitura das conquistas e, na página Família, a escolha de quem vai jogar. A migration põe os jogos na fila da loja de novo, 25 por vez, e essa fila passa na frente das outras leituras. Falta cada responsável seguir o [roteiro](BACKLOG.md#roteiro-de-conferência-com-a-steam) na própria conta.

**Publicado** em 01/01/2027, no site 0.1.94, com a migration `0012` aplicada (GH-091, D-039): o nome interno da conquista e os 100% também provam o fim da campanha, e a Biblioteca pergunta "Você zerou?" quando há só pistas. A migration põe na fila os jogos sem final conhecido, 4 por vez: a leitura toda leva cerca de 12 a 14 horas, porque divide a vez com a atualização das contas.

**Publicado** em 01/01/2027, no site 0.1.92, com a migration `0011` aplicada (GH-090, D-038): mais campanhas reconhecidas como terminadas, com uma lista conferida, e sem os enganos, como o Rocket League. A migration põe 27 jogos na fila de leitura, 4 por vez.

**Publicado** em 01/01/2027, no site 0.1.90 (GH-089): programas, como Soundpad e Wallpaper Engine, fora do Histórico e das instalações recentes. Sem migration.

**Publicados** em 01/01/2027, com a migration `0010` aplicada (GH-082 a GH-088): fim da campanha pela conquista, página Família com o gosto em comum e os Jogos Bestas, lista da família dentro da Biblioteca, Histórico enxuto, Início como vitrine das outras abas, estado do jogo pelo botão direito na Biblioteca e no Início e rankings da Loja. Conferidos com uma conta real. Falta a do outro colaborador e um celular de verdade. O fim da campanha é lido aos poucos, 4 jogos por vez: até terminar, "Finalizados" fica incompleto. A D-037 ainda espera a confirmação dos dois.

**Conta nova da Cloudflare** desde 31/12/2026 (GH-059, D-026), em <https://game-hub-pragas.pragasdev.workers.dev>. **Cada computador precisa do coletor 0.2.2 ou mais novo**, instalado por cima, sem conectar de novo. Como publicar: [INFRASTRUCTURE.md](INFRASTRUCTURE.md#acesso-para-publicar).

**Biblioteca completa da Steam publicada** (GH-064, D-029) em 31/12/2026, com a chave cadastrada e lendo as contas reais. Os acertos da GH-065 também estão no ar. A leitura é automática (GH-066), com a migration `0006` aplicada, e as três contas já têm as conquistas lidas. Falta conferir horas, datas e conquistas com a Steam (GH-037).

**Família Steam publicada** (GH-067, D-031) em 31/12/2026, com a migration `0008` aplicada e o coletor 0.3.0 lançado. Lida de verdade pelo coletor 0.4.0, com até 5 ms de processamento. Falta comparar com a tela da Steam. As imagens mais rápidas (GH-069) também estão no ar.

**Avisos de versão nova e versões no rodapé publicados** (GH-076, D-034) em 31/12/2026, com o coletor 0.5.0. O botão do site que atualiza o coletor só poderá ser visto por completo na próxima versão.

**Aba Loja publicada** em 31/12/2026 (GH-070 a GH-073, D-032): destaques e sugestões escolhidos pelo gosto de cada um, ofertas, em alta, descobertas e mais vendidos. Até 4 ms de processamento nas listas; os detalhes da prévia (`/api/store/:id`) ficam em 1 a 2 ms, com um pico de 9 ms em 62 pedidos, a vigiar. As sugestões combinaram com a conta de um dos responsáveis; falta o outro conferir e testar em um celular. A prévia com trailer em todas as fileiras (GH-075), que cresce sem cobrir as vizinhas (GH-077), também está no ar.

**Coletor com atualização automática** (GH-074, D-033) desde a 0.4.0, em 31/12/2026, com a migration `0009` aplicada. A troca para a 0.5.0 funcionou em um computador real, pelo menu do ícone. Os dois responsáveis já estão na 0.5.0.

**Novo visual dos destaques da Loja publicado** em 31/12/2026 (GH-080), sem migration.

**Trailers corrigidos e publicados** em 31/12/2026: a prévia da visão geral e da Loja avalia todos os vídeos do jogo (GH-078), e os destaques da Loja também tocam o trailer (GH-079).

**Menos pausas por autorização** (GH-081, D-035): brechas do hook fechadas e recusas com alternativa. Falta um dos responsáveis aplicar à mão o trecho com as liberações, que está no Pull Request da tarefa.

**Direcionamento das fontes** (D-031): API oficial, depois APIs internas da Steam e de terceiros confiáveis; o coletor, só para o que depende do computador.

**Painel de filtros da Biblioteca** (GH-068, D-030) publicado em 31/12/2026, com a migration `0007` aplicada. Os jogos fora da conta de um dos responsáveis foram removidos, com a lista aprovada por ele. Conferido com a conta real: não voltam pela leitura da conta nem pelo coletor.

**Segunda etapa concluída.** Coleta local ampliada (GH-048 a GH-052) publicada em 31/12/2026. O contrato com a API da Steam é a [D-022](DECISIONS.md).

**Identidade visual nova no ar** desde 31/12/2026 (GH-056). Antes de criar ou mudar uma tela, leia [DESIGN.md](DESIGN.md).

**Home gamer, lista de jogos e página de cada jogo no ar** desde 31/12/2026 (GH-057, GH-058 e GH-025), com a migration `0004` aplicada. Falta usar com conta real, medir `/api/discover` na Cloudflare e testar o botão Jogar. Para citar um jogo numa tela, use `GameLink`.

**Primeira etapa, em execução.** Site, coletor para Windows e Cloudflare (D-016 a D-021). O andamento está no [backlog](BACKLOG.md#primeira-etapa-do-jogo-ao-site).

**Fase 0 (Fundação).** Concluída no primeiro computador. O segundo está preparado e em revisão (GH-009). O código está em [Baratoo/game-hub-pragas](https://github.com/Baratoo/game-hub-pragas) e o site, em <https://game-hub-pragas.pragasdev.workers.dev>.

**Coletor 0.5.0** disponível nas [versões do GitHub](https://github.com/Baratoo/game-hub-pragas/releases/latest), com sessões a partir de 10 segundos (GH-053). A 0.2.0 foi validada no primeiro computador com uma conta e um jogo reais (GH-046); a 0.2.1 foi instalada no segundo, por cima da 0.1.0, sem conectar de novo.

## Validado nos dois computadores

Lint, formatação, typecheck, testes unitários, build e testes e2e em tamanho de desktop e celular. No segundo, também o site com a API e o banco locais e os testes do coletor.

## Ainda não comprovado

- Proteção da `main` na prática: as regras estão ativas no GitHub, e o merge do PR #1 ficou bloqueado até o CI passar. Falta ver a recusa de um push direto (GH-008).
- No segundo computador, uma conversa nova em que o Claude explique o projeto e recomende a próxima tarefa só com "vamos começar" (GH-009).
- Uso real dos subagents e do Superpowers, que já aparecem carregados no segundo computador, e a pergunta antes de uma instalação (GH-004 e GH-005). O bloqueio de `.env` pelo hook e o carregamento das skills copiadas já foram vistos em uso.

## Bloqueios

- Para concluir a GH-046, falta o segundo colaborador confirmar que o README bastou. O coletor já está instalado e enviando no segundo computador.

## Próximos passos

1. Seguir a primeira etapa, na ordem do backlog.
2. GH-036: confirmar em uma sessão nova que o versionamento segue sem confirmações a cada passo.
3. GH-009: no segundo computador, abrir uma conversa nova e dizer "vamos começar".

## Pontos de atenção

- A API da Família Steam é interna e pode mudar sem aviso. A sessão vale cerca de 7 meses; o coletor avisa quando for preciso ler outro QR Code.
- O registro local de sessões da Steam (`logs/gameprocess_log.txt`) pode ser cortado por ela. Convém que cada um guarde uma cópia **fora do repositório**, porque ele contém dados pessoais.
- O plano gratuito da Cloudflare dá 10 ms de processamento por requisição. Os envios em si ficam em até 5,3 ms. Os picos, de até 14,7 ms e sem erro, coincidem com a consulta à loja da Steam feita junto do envio; só ocorrem quando há jogos novos sem capa. A tarefa periódica ficou entre 4 e 11 ms em 31/12/2026, sem erro: pouca folga, a vigiar. Nova medição no mesmo dia: 6 a 8 ms na tarefa periódica, com pico de 11 ms; até 6 ms em `/api/store` e 7 ms em `/api/discover`. As tarefas novas da GH-082 e da GH-083 ainda não foram medidas na Cloudflare.
- Nomes e capas chegam em lote, até 50 jogos a cada envio e na tarefa periódica (GH-054). Publicado em 31/12/2026: 308 de 324 jogos com capa.
- O TypeScript está na versão 6 de propósito (veja D-004 em [DECISIONS.md](DECISIONS.md)).
