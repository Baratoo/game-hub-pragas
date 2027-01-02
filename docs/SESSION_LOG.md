# Registro das sessões

Resumo das sessões relevantes. **Acrescente no fim** e não edite entradas antigas: isso evita conflitos.

Modelo: data e título; o que foi feito; validações; decisões; próximo passo.

## 31/12/2026: Fundação do projeto

- **Feito:** aplicação Next.js com página inicial, testes, CI, notebooks, skills, subagents, permissões, hook e modelos do GitHub.
- **Validações locais:** lint, formatação, typecheck, testes unitários, build e e2e passaram.
- **Decisões:** D-001 a D-012. Mudanças em relação ao plano: ESLint 10 no lugar do 9, que ficou obsoleto, e Superpowers 7.0.2, a versão fixada pelo marketplace oficial, no lugar da 7.1.0.
- **Também validado:** instalação, typecheck e build em uma cópia limpa; hook bloqueando a leitura de um `.env`.
- **Não comprovado:** CI no GitHub, instalação no segundo computador, subagents e Superpowers em uma sessão nova.
- **Próximo passo:** GH-006.

## 31/12/2026: Publicação no GitHub

- **Feito:** commit inicial, repositório público `Baratoo/game-hub-pragas` e push da `main`.
- **Validações:** os cinco jobs do CI passaram no GitHub, incluindo build e e2e; nenhum deploy foi disparado.
- **Próximo passo:** convidar o segundo colaborador (GH-006) e proteger a `main` (GH-008).

## 31/12/2026: Revisão da fundação

- **Feito:** proteção da `main` ativada no GitHub; leitura dos notebooks, planejamento e uso de skills ficaram proporcionais à tarefa; skill `shadcn` corrigida para `pnpm exec shadcn`; convite movido da GH-006 para a GH-009, liberando as pesquisas.
- **Decisões:** D-013 e D-014.
- **Não comprovado:** recusa de push direto e de merge sem CI verde (GH-008).
- **Próximo passo:** GH-010 e GH-011.

## 31/12/2026: Versionamento automático

- **Feito:** PR #1 integrado; regras, skills, permissões e hook atualizados para levar a alteração aprovada até a `main` sem confirmações individuais; corrigida a brecha do `pnpm exec shadcn add`.
- **Validações:** 149 testes unitários; o merge do PR #1 ficou bloqueado até o CI passar.
- **Decisão:** D-015.
- **Não comprovado:** o fluxo completo em uma sessão nova (GH-036) e a recusa de push direto (GH-008).
- **Próximo passo:** GH-010 e GH-011.

## 31/12/2026: Discovery Steam

- **Feito:** pesquisa de autenticação, biblioteca, conquistas, capas, histórico, amigos, família e serviço local (GH-010 a GH-016), com visão consolidada em `RESEARCH.md`.
- **Principal conclusão:** o histórico de sessões não é recuperável; só existe com coleta contínua ou registro manual.
- **Método:** documentação oficial, chamadas públicas sem chave e relatos da comunidade, identificados como tal. Nenhuma chave ou conta foi usada.
- **Decisões:** nenhuma tomada. Nove perguntas em aberto em `DECISIONS.md`.
- **Próximo passo:** revisão pelos dois (GH-017) e teste com chave real (GH-037).

## 31/12/2026: Pesquisa desktop e híbrida

- **Feito:** exame somente leitura dos arquivos da Steam em um computador, estudo de projetos existentes e comparação de arquiteturas (GH-038).
- **Principal conclusão:** a Steam guarda no computador sessões passadas com início e fim; a web pode importá-las sem um programa instalado.
- **Correção:** o Steam Replay tem um método não documentado, ao contrário do que a pesquisa anterior registrava.
- **Decisões:** nenhuma tomada. A arquitetura atual não mudou.
- **Próximo passo:** revisão pelos dois (GH-017) e GH-037.

## 31/12/2026: Planejamento da primeira etapa

- **Feito:** pesquisas encerradas; arquitetura, decisões, roadmap, escopo e backlog refeitos para site, coletor e Cloudflare. As tarefas GH-017 a GH-021 e GH-023 foram absorvidas pela primeira etapa; GH-035 (MCP do Supabase) perdeu o sentido.
- **Validações:** build estático do Next.js em uma cópia do projeto; atribuição das sessões à conta certa. Nenhum código do projeto mudou.
- **Decisões:** D-016 a D-018 aceitas; D-019 e D-020 propostas.
- **Próximo passo:** aprovar o plano e iniciar a GH-039.

## 31/12/2026: Primeira etapa, do jogo ao site

- **Feito:** site estático, API e banco publicados na Cloudflare gratuita; coletor em C# instalado neste computador; CI do coletor obrigatório na `main`.
- **Validações:** 197 testes do site e da API, 25 do coletor e 8 no navegador. Em produção: a Steam responde à Cloudflare, uma entrada falsa é recusada e cada chamada gasta até 1 ms. Nos registros reais, 525 sessões encontradas e 4 sem conta comprovada, que não são enviadas.
- **Decisões:** D-019 a D-021. Coletor sem compactação: arquivo maior, mas 13 MB de memória em vez de 121 MB.
- **Não comprovado:** entrada real, conexão do coletor e sessão ao vivo (GH-046); segundo computador (GH-009).
- **Próximo passo:** GH-046.

## 31/12/2026: Coletor 0.1.0 no GitHub

- **Feito:** instalador gerado da `main` e publicado como versão `v0.1.0`; instalação explicada no README.
- **Validações:** 27 testes do coletor; busca por caminhos, nomes e contas da Steam no arquivo, sem achados; arquivo baixado do GitHub idêntico ao gerado.
- **Não comprovado:** o teste real (GH-046).
- **Próximo passo:** GH-046.

## 31/12/2026: Primeiro teste real

- **Feito:** entrada com a Steam, conexão do coletor e um jogo real aberto e fechado neste computador (GH-046).
- **Validações:** histórico enviado igual ao registro local em sessões, jogos e tempo total; sessão ao vivo no site sem ação manual, sem duplicar nem sobrepor. Processamento de até 6 ms por chamada, dentro do limite gratuito de 10 ms.
- **Não comprovado:** segundo computador (GH-009).
- **Próximo passo:** liberar a conta do segundo colaborador e instalar o coletor no computador dele.

## 31/12/2026: Segundo computador preparado

- **Feito:** ferramentas, projeto e Superpowers 7.0.2 instalados no segundo computador; segundo colaborador com permissão de escrita no GitHub (GH-009). O Node 24.24.0 e o pnpm ficaram em uma pasta separada, sem nvm, porque outro projeto usa o Node 26. README corrigido com esse caso, o banco local e a reabertura do aplicativo.
- **Validações:** lint, formatação, typecheck e build; 197 testes do site e da API, 8 no navegador e 27 do coletor. Site, API e banco locais respondendo juntos. Skills, subagents e Superpowers carregados; o hook bloqueou a leitura de `.env`.
- **Não comprovado:** o "vamos começar" em uma conversa nova (GH-009); entrada com a Steam e coletor instalado no segundo computador (GH-046).
- **Próximo passo:** liberar o SteamID do segundo colaborador e instalar o coletor.

## 31/12/2026: Evolução da coleta local

- **Feito:** coletor 0.2.0 com jogos instalados, horas locais, família, Oficina e movimentações; banco e API com origem por informação (D-022); página "Dados do computador"; recuperação de falhas (GH-048 a GH-052).
- **Validações:** testes do site, da API, do navegador e do coletor; leitura real de um computador passada pela API em memória duas vezes, sem duplicar. Nenhuma movimentação contradiz os jogos instalados, e a última vez jogado da Steam confere com as sessões em 38 de 39 jogos.
- **Descobertas:** "Launching shared app" também aparece para jogo próprio; só é da família quando o dono é outro. Um item da Oficina pode ter sido assinado por outra conta do mesmo computador.
- **Limites:** a Oficina traz só códigos, sem nomes. Jogos sem nome no computador esperam a tarefa diária ou a API da Steam.
- **Não comprovado:** nada disto foi publicado na Cloudflare nem instalado; falta a migration `0002_local_data.sql`.
- **Próximo passo:** publicar, com autorização, e conferir com dados reais.

## 31/12/2026: Segunda etapa publicada

- **Feito:** migration `0002_local_data.sql` aplicada, site publicado e coletor 0.2.0 lançado no GitHub.
- **Validações:** atualização real da 0.1.0 para a 0.2.0 sem conectar de novo; sessões preservadas e dados novos iguais no computador e no site; reabrir o coletor não reenviou nada. Processamento de até 5 ms por chamada.
- **Segundo computador:** coletor conectado e sessões recebidas. Falta a confirmação do segundo colaborador de que o README bastou (GH-046).
- **Próximo passo:** o segundo colaborador atualizar para a 0.2.0; integração com a API da Steam (GH-037).

## 31/12/2026: Coletor no segundo computador e sessões curtas

- **Feito:** coletor 0.1.0 instalado e conectado no segundo computador (GH-046). O mínimo de uma sessão caiu de 1 minuto para 10 segundos, a pedido de um dos responsáveis (GH-053).
- **Validações:** 172 sessões do histórico marcadas como enviadas no segundo computador; 30 testes do coletor, incluindo os limites de 9 e 10 segundos.
- **Não comprovado:** sessão ao vivo no segundo computador e sessão curta no site. A regra nova só vale depois de publicar e instalar outra versão do coletor.
- **Próximo passo:** publicar a versão nova do coletor.

## 31/12/2026: Coletor 0.2.1 e capas em lote

- **Feito:** coletor 0.2.1 lançado no GitHub. Nomes e capas passaram a vir em lote da loja da Steam (GH-054).
- **Validações:** com 32 jogos reais em um banco local descartável, uma consulta completou 31. O outro, 1182480, não tem página na loja.
- **Não comprovado:** nada disto foi publicado na Cloudflare; a 0.2.1 não foi instalada em nenhum computador.
- **Próximo passo:** publicar o site, com autorização, e instalar a 0.2.1. Não há migration nova.

## 31/12/2026: Capas em lote publicadas

- **Feito:** `main` publicada na Cloudflare, com a GH-054. Sem migration.
- **Validações:** 207 testes, 14 no navegador e CI verde; páginas, entrada e proteção da API conferidas no ar. O segundo computador enviou os dados da biblioteca pela primeira vez.
- **Atenção:** esse envio chegou a 9,9 ms de processamento, perto do limite gratuito de 10 ms. Nenhum erro.
- **Não comprovado:** um lote real de capas em produção. No momento da conferência, 261 jogos ainda não tinham sido consultados.
- **Próximo passo:** conferir as capas depois do próximo envio ou da tarefa diária.

## 31/12/2026: Causa do pico de processamento

- **Correção:** o registro anterior atribuía o pico ao tamanho do envio. Medindo, ler e validar 283 jogos gasta menos de 1 ms, e 5.000, menos de 2 ms. Os picos coincidem com a consulta à loja da Steam no mesmo envio; o maior foi de 14,7 ms, sem erro.
- **Decisão:** não dividir os envios, porque não resolveria. Se aparecerem erros de limite, diminuir `GAMES_PER_CHECK` em `worker/index.ts`.
- **Capas em lote comprovadas no ar:** todos os 324 jogos consultados, 308 com capa.

## 31/12/2026: Página Configurações

- **Feito:** cadastro de pessoas pelo site, com SteamID ou link do perfil (GH-055).
- **Validações:** testes da API, incluindo convidado tentando administrar e corte imediato do acesso; testes no navegador; formato da resposta conferido com a Steam real.
- **Não comprovado:** falta aplicar a migration `0003_allowed_people.sql` e publicar. **A migration vem antes do deploy:** sem a tabela, ninguém consegue entrar.
- **Próximo passo:** aplicar a migration `0004_user_games.sql` e publicar, com autorização.

## 31/12/2026: Coletor 0.2.1 no segundo computador

- **Feito:** atualização da 0.1.0 para a 0.2.1 no segundo computador, sem conectar de novo.
- **Validações:** as 211 sessões locais foram preservadas; uma sessão ao vivo de 35 segundos foi registrada e aceita pelo site. O segundo colaborador confirmou as capas que faltavam no histórico.
- **GH-053 concluída:** o segundo colaborador confirmou que a sessão de 35 segundos aparece no site.
- **Próximo passo:** a confirmação do README (GH-046).

## 31/12/2026: Configurações no ar

- **Feito:** migration `0003_allowed_people.sql` aplicada e site publicado (GH-055).
- **Validações:** páginas e entrada respondendo; API recusa quem não entrou; usuários e sessões preservados.
- **Não comprovado:** liberar uma pessoa real pelo site.
- **Próximo passo:** um dos responsáveis testar em Configurações.

## 31/12/2026: Identidade visual e telas novas

- **Feito:** menu lateral, visão geral, histórico com faixa de 24 horas, biblioteca com capas, computadores e entrada (GH-056). Componentes do shadcn/ui adicionados, sem pacote novo.
- **Decisões:** D-024 e [DESIGN.md](DESIGN.md).
- **Validações:** testes do site e da API, e2e em desktop e celular e capturas em cinco larguras.
- **Não comprovado:** uso no site publicado.
- **Próximo passo:** aprovar o layout e publicar.

## 31/12/2026: Identidade visual no ar

- **Feito:** layout aprovado, integrado e publicado (GH-056). Sem mudança na API nem no banco.
- **Validações:** todas as páginas respondem, a API recusa quem não entrou, a entrada abre em desktop e celular, e usuários, sessões e computadores foram preservados.
- **Não comprovado:** navegação no site publicado com uma conta real.
- **Próximo passo:** os dois colaboradores usarem as telas novas e apontarem ajustes.

## 31/12/2026: Home gamer, histórico e biblioteca reorganizados

- **Feito:** visão geral com continuar, retomar, recomendações, favoritos e descobrir; números e gráfico no histórico; todos os jogos, com busca, favorito e estado, na biblioteca (GH-057, GH-025).
- **Decisões:** D-025.
- **Validações:** testes do site, da API e e2e em desktop e celular; capturas em quatro larguras com 332 jogos reais em um banco local descartável e a loja real da Steam.
- **Não comprovado:** nada foi publicado; o tempo de processamento de `/api/discover` na Cloudflare não foi medido. O botão "Jogar" não foi clicado com a Steam aberta.
- **Próximo passo:** aplicar a migration `0004_user_games.sql` e só depois publicar, com autorização.

## 31/12/2026: Aba Jogos e página de cada jogo

- **Feito:** GH-058, juntada à home gamer (GH-057). A aba Jogos substitui a Biblioteca e mantém favorito, estado e jogar; o endereço antigo leva ao novo. `GET /api/local` passa a devolver até 1000 instalações, com a capa.
- **Decisões:** a página usa `/jogo?id=`, porque o site é estático e não conhece os jogos ao ser gerado. Instalados, tempo e família viraram filtros e dados na página do jogo, com aprovação.
- **Validações:** testes do site e da API, e2e em desktop e celular e capturas com dados reais.
- **Não comprovado:** uso no site publicado.
- **Próximo passo:** publicar, com autorização.

## 31/12/2026: Publicação da home gamer e da aba Jogos

- **Feito:** migration `0004_user_games.sql` aplicada e site publicado (GH-057, GH-058, GH-025).
- **Validações:** páginas respondem, a API recusa quem não entrou, `/coleta` leva a `/jogos`, a entrada abre em desktop e celular, e os dados existentes foram preservados.
- **Não comprovado:** navegação com conta real, recomendações e botão Jogar no site publicado.
- **Próximo passo:** os dois colaboradores usarem as telas e apontarem ajustes.

## 31/12/2026: Mudança para a conta da Cloudflare do projeto

- **Feito:** GH-059. Site antigo pausado, banco copiado e site publicado na conta nova. O endereço antigo virou atalho, sem banco. Coletor 0.2.2 lançado.
- **Decisões:** D-026.
- **Validações:** conteúdo de todas as tabelas idêntico nos dois bancos, nenhuma migration pendente, páginas respondendo, API recusando quem não entrou. No primeiro computador, a 0.2.2 foi instalada por cima e enviou dados sem conectar de novo nem duplicar. Um responsável usou o site no endereço novo.
- **Não comprovado:** 0.2.2 no segundo computador e deploy feito pelo segundo responsável.
- **Próximo passo:** instalar a 0.2.2 no segundo computador e fazer nele o login da conta, que os dois compartilham. Só depois, com autorização, excluir o Worker e o banco antigos.

## 31/12/2026: Menu no topo e fileiras com setas

- **Feito:** menu horizontal, fileiras de capas com setas e visão geral que abre direto no banner (GH-060). Pesquisa de skills de design em `SKILLS.md`.
- **Decisões:** D-027.
- **Validações:** testes do site e da API, 40 testes e2e em desktop e celular e capturas em quatro larguras com jogos reais em um banco local descartável.
- **Não comprovado:** toque em um celular de verdade; nada foi publicado.
- **Próximo passo:** publicar, com autorização.

## 31/12/2026: Menu no topo publicado e skill de acabamento

- **Feito:** site publicado com a GH-060, com autorização. Skill `emil-design-eng` copiada, com autorização, depois de lida inteira.
- **Validações:** conta e migrations conferidas antes; páginas e `/api/health` responderam 200, com os mesmos arquivos do build.
- **Não comprovado:** telas com login no site publicado.

## 31/12/2026: Acabamento da interface

- **Feito:** resposta ao clique, contorno nas capas e abertura do menu do celular (GH-061). As regras de movimento estão no `DESIGN.md`.
- **Validações:** 225 testes, 40 testes e2e e medição dos efeitos no navegador, com dados simulados.
- **Publicado** no mesmo dia, com autorização: páginas e `/api/health` responderam 200, com o mesmo estilo do build.
- **Não comprovado:** a sensação em um celular de verdade e as telas com login no site publicado.

## 31/12/2026: Vitrine na visão geral

- **Feito:** GH-062. A capa se expande com o mouse e mostra trailer, gêneros, sinopse, estúdio, ano e avaliação; o destaque ganhou gêneros e sinopse.
- **Validações:** testes unitários, da API e e2e; jogos reais em banco descartável, com o trailer começando em até 1,4 s e a peça sempre dentro da tela.
- **Decisão:** D-028.
- **Não comprovado:** uso com conta real e tempo de processamento de `/api/store` na Cloudflare.
- **Próximo passo:** publicar, com autorização.

## 31/12/2026: Publicação da vitrine

- **Feito:** GH-062 publicada, versão `96aee594`, sem migration.
- **Validações:** páginas e `/api/health` com 200; `/api/store` recusa quem não entrou; arquivos no ar iguais aos do build.
- **Não comprovado:** vitrine com conta real no site publicado e tempo de processamento de `/api/store` na Cloudflare.
- **Próximo passo:** um dos responsáveis conferir a página inicial, já com a conta dele.

## 31/12/2026: Site em monitores grandes

- **Feito:** GH-063. A largura das páginas acompanha a tela acima do Full HD, com 6, 8 ou 10 capas por linha e o texto do destaque ao lado do banner.
- **Validações:** testes unitários e e2e, com um teste novo em 1920, 2560, 3440 e 3840 px; jogos reais em banco descartável.
- **Limite conhecido:** no Histórico, a capa do jogo mais jogado passa do tamanho original da imagem e pode perder nitidez em telas muito largas.
- **Próximo passo:** publicar, com autorização.

## 31/12/2026: Publicação do ajuste para monitores grandes

- **Feito:** GH-063 publicada, versão `fc535549`, sem migration.
- **Validações:** páginas e `/api/health` com 200; arquivos no ar iguais aos do build.
- **Atenção:** o PR #44, aberto, também usa o número GH-063 e mexe na página inicial, na aba Jogos e no menu. Precisa de outro número e de atualizar com a `main`.

## 31/12/2026: Biblioteca completa da Steam

- **Feito:** GH-064. Leitura da conta pela API oficial, aba Biblioteca e página do jogo em abas.
- **Validações:** testes unitários, da API com Steam falsa e e2e; o código do servidor rodou contra os endereços públicos da Steam; capturas em 390, 820, 1440, 1920, 2560 e 3840 px.
- **Decisão:** D-029.
- **Não comprovado:** tudo que exige a chave (biblioteca, horas, datas e conquistas da pessoa) com conta real, e o tempo de processamento na Cloudflare.
- **Próximo passo:** cadastrar a chave, aplicar a migration `0005` e publicar, com autorização.

## 31/12/2026: Publicação da Biblioteca e acertos

- **Feito:** GH-064 publicada, versão `f0bb8e7a`, com a migration `0005`. GH-065 implementada.
- **Validações:** três contas reais lidas; páginas e `/api/health` com 200; áreas pessoais recusam quem não entrou; testes unitários, da API e e2e.
- **Medido na Cloudflare:** até 8 ms de processamento, dos 10 ms permitidos. A tarefa periódica gastou 7 ms com um lote da loja, por isso cada passagem faz um só tipo de trabalho.
- **Não comprovado:** processamento de uma passagem só com conquistas.
- **Próximo passo:** publicar a GH-065, com autorização.

## 31/12/2026: Publicação dos acertos da Biblioteca

- **Feito:** GH-065 publicada, versão `87b649d7`, sem migration.
- **Validações:** páginas e `/api/health` com 200; `/api/local` recusa quem não entrou.
- **Próximo passo:** cada pessoa conferir horas, datas e conquistas da própria conta com a Steam (GH-037).

## 31/12/2026: Botão Atualizar mais leve

- **Feito:** o botão lê a biblioteca e as conquistas; as capas ficam só para a tarefa periódica (GH-065).
- **Motivo:** medido em produção, o pedido gastou 12 ms, acima dos 10 ms do plano gratuito, sem falhar.
- **Validações:** 241 testes de unidade e API e 57 no navegador.
- **Próximo passo:** medir de novo depois de publicar.

## 31/12/2026: Leitura automática da Steam

- **Feito:** GH-066. Sai o botão Atualizar; aplicativos internos da Steam ganham nome e saem da lista de jogos.
- **Medido:** tirar as capas do botão não bastou: pedido e tarefa periódica continuaram em 12 ms. Agora cada pedido faz um só tipo de trabalho, em lotes menores.
- **Validações:** testes unitários, da API e e2e.
- **Próximo passo:** aplicar a migration `0006` e publicar, com autorização.

## 31/12/2026: Publicação da leitura automática

- **Feito:** GH-066 publicada, versão `213fec73`, com a migration `0006`.
- **Medido na Cloudflare:** leitura da conta 4 ms; conquistas de 2 a 6 ms; tarefa periódica 8 ms. Antes, 12 ms. O limite é 10 ms.
- **Validações:** três contas lidas sem falha, com conquistas de 112, 203 e 194 jogos consultadas.
- **Próximo passo:** cada pessoa comparar alguns jogos com a Steam (GH-037) e descobrir o nome de quatro jogos vistos em outras contas.

## 31/12/2026: Pesquisa da Família Steam

- **Feito:** pesquisa da GH-067, sem código.
- **Resultado:** os arquivos locais encontram 97% dos jogos compartilháveis conferidos, mas misturam contas e não dizem o dono. A API oficial, consultada por membro, resolve isso.
- **Descartado:** token da sessão e o arquivo de licenças codificado.
- **Próximo passo:** os responsáveis escolherem a forma de coleta.

## 31/12/2026: Painel de filtros da Biblioteca (GH-068)

- **Feito:** filtros e ordenação em um painel ao lado da busca, com várias opções por categoria; tabela `removed_games` para o que sai da biblioteca não voltar pela sincronização.
- **Validações:** lint, formatação, tipos, 243 testes, build e 63 testes e2e (3 pulados de propósito); painel visto em 390, 1440 e 2560 px.
- **Decisão:** D-030.
- **Não feito:** migration `0007` em produção, remoção dos jogos e publicação. Esperam autorização.
- **Próximo passo:** aprovar a lista de remoção, aplicar a migration e publicar.

## 31/12/2026: Remoção dos jogos fora da conta e publicação (GH-068)

- **Feito:** migration `0007` aplicada, site publicado (versão `d9001025`) e 148 jogos removidos da biblioteca de um dos responsáveis, com lista aprovada por ele. Um jogo instalado foi mantido a pedido.
- **Validações:** páginas respondendo e arquivos iguais aos do build; nenhuma linha restante dos 148; totais das outras pessoas e dos jogos da conta iguais aos de antes.
- **Cópia de segurança:** só no computador do responsável, fora do repositório, por conter dados pessoais.
- **Não comprovado:** a primeira sincronização real depois da remoção.

## 31/12/2026: Remoção conferida com a conta real (GH-068)

- **Validações:** depois da remoção, a conta foi lida de novo e o coletor enviou uma sessão e a lista de horas. Nenhum dos 148 jogos voltou, e a sessão nova chegou.

## 31/12/2026: Imagens mais rápidas

- **Feito:** GH-069. Pedidos adiantados no HTML, banner imediato na visão geral, imagens menores onde cabem e memória das que falham.
- **Medido:** imagens visíveis prontas de 8% a 18% mais cedo; na Biblioteca, de 2,1 s para 1,8 s.
- **Validações:** 245 testes de unidade e API, 61 e2e.
- **Próximo passo:** publicar, com autorização, e concluir a Família Steam (GH-067).

## 31/12/2026: Família Steam (GH-067)

- **Feito:** entrada por QR Code e leitura da família no coletor 0.3.0; tabelas, API, aba Família, e donos e cópias na Biblioteca e na página do jogo.
- **Validado com conta real:** entrada, renovação da sessão e os dados da família, com um programa de teste.
- **Validações:** testes de unidade, API, coletor e 71 e2e; telas vistas de 390 a 1920 px.
- **Decisão:** D-031, com o novo direcionamento das fontes.
- **Não comprovado:** o caminho inteiro em produção e a comparação com a tela da Steam.
- **Próximo passo:** com autorização, aplicar a migration `0008`, publicar o site e lançar o coletor 0.3.0, nesta ordem.

## 31/12/2026: Publicação da Família Steam e das imagens (GH-067, GH-069)

- **Feito:** migration `0008` aplicada, site publicado (versão `cbc54162`) e coletor 0.3.0 lançado, com autorização. Cópia do banco guardada fora do repositório.
- **Validações:** páginas respondendo e iguais ao build, API fechada sem entrada, contas e sessões presentes no banco, e arquivo da versão com o mesmo SHA-256 do gerado.
- **Não comprovado:** a primeira leitura real da família pelo coletor e o processamento dela na Cloudflare.
- **Próximo passo:** instalar o coletor 0.3.0 e ler o QR Code.

## 31/12/2026: Aba Loja

- **Feito:** dados públicos da loja (GH-070), cálculo do gosto no navegador (GH-071), página (GH-072) e destaques com descobertas (GH-073).
- **Validações:** testes unitários, do Worker e e2e; listas lidas da loja real em servidor local; telas conferidas de 390 a 2560 px com jogos reais e bibliotecas inventadas.
- **Decisão:** D-032.
- **Não comprovado:** processamento na Cloudflare, contas reais e celular de verdade.
- **Próximo passo:** publicar, com o ok de um dos responsáveis.

## 31/12/2026: Coletor que se atualiza sozinho (GH-074)

- **Feito:** atualização automática no coletor 0.4.0, versão de cada computador no site e versão mínima por tela.
- **Validado de verdade:** procura, download e conferência da 0.3.0 pelo GitHub, sem instalar.
- **Decisão:** D-033.
- **Não comprovado:** a troca automática completa, que só pode ser vista na primeira versão depois da 0.4.0.
- **Próximo passo:** com autorização, migration `0009`, site e coletor 0.4.0, nesta ordem.

## 31/12/2026: Publicação do coletor 0.4.0 e da aba Loja (GH-070 a GH-074)

- **Feito:** migration `0009` aplicada, site publicado (versão `0b5cf2b9`) já com a aba Loja, e coletor 0.4.0 lançado, com autorização de um dos responsáveis. Cópia do banco guardada fora do repositório.
- **Validações:** páginas respondendo e iguais ao build, API fechada sem entrada, e a 0.4.0 encontrada, baixada e conferida pelo atualizador, sem instalar.
- **Não comprovado:** a troca automática, a primeira leitura da família e a Loja com contas reais.
- **Próximo passo:** instalar a 0.4.0 nos dois computadores e ler o QR Code da família em um deles.

## 31/12/2026: Prévia dos jogos na Loja

- **Feito:** prévia da visão geral também nos mais vendidos, e preço dentro da prévia (GH-075), sem criar outro componente.
- **Validações:** e2e com mouse, toque e movimento reduzido; trailers reais da Steam tocando nas cinco seções, em demonstração local.
- **Próximo passo:** publicar, com o ok de um dos responsáveis.

## 31/12/2026: Aviso de versão nova (GH-076)

- **Feito:** avisos separados do site e do coletor, versões no rodapé e botão que pede a atualização ao coletor 0.5.0. Testes de navegador deixaram de poder falar com o GitHub (`tests/e2e/test.ts`).
- **Comprovado:** a Família Steam de ponta a ponta com a conta real, e a tarefa periódica com a Loja em 4 ms.
- **Decisão:** D-034.
- **Próximo passo:** com autorização, publicar o site e lançar o coletor 0.5.0, que também prova a troca automática.

## 31/12/2026: Prévia da Loja sem cobrir os vizinhos

- **Feito:** a prévia da Loja deixou de flutuar e passou a crescer dentro da fileira (GH-077). A visão geral continua com a prévia dela.
- **Validações:** 170 capas medidas em seis larguras, de 660 a 2560 px, no começo, meio e fim das fileiras: nenhuma sobreposição, corte ou salto. Teclado, toque e movimento reduzido também.
- **Próximo passo:** publicar, com o ok de um dos responsáveis.

## 31/12/2026: Publicação dos avisos de versão e correção (GH-076)

- **Feito:** site e coletor 0.5.0 publicados, com autorização. Depois, correção: o site perguntava a versão ao GitHub a cada página, e gastou metade da cota de uma hora em poucos minutos.
- **Comprovado:** troca da 0.4.0 para a 0.5.0 em um computador real. O endereço `gamehub-pragas://` é aceito pelo Windows, sem abrir um segundo coletor.
- **Medido em produção:** Loja e tarefa periódica até 4 ms, Família 6 ms, Biblioteca e visão geral 7 ms, envio de sessões 9 ms. O limite é 10 ms: o envio é o primeiro a vigiar.
- **Não comprovado:** troca pelo botão do site e pela busca de hora em hora.

## 31/12/2026: Publicação da prévia da Loja (GH-075 e GH-077)

- **Feito:** site 0.1.78 publicado, versão `5a77793f` na Cloudflare, com autorização de um dos responsáveis. Sem migration.
- **Validações:** páginas no ar iguais ao build, API fechada sem entrada e prévia abrindo dentro da fileira no site publicado, com dados inventados só no navegador do teste.
- **Medido em produção:** com uma conta real, as rotas da Loja gastaram até 3 ms.
- **Não comprovado:** se as sugestões fazem sentido para cada pessoa.
- **Próximo passo:** cada um abrir a Loja e dizer o que achou das sugestões.

## 31/12/2026: Loja conferida com uma conta real

- **Comprovado:** um dos responsáveis abriu a Loja publicada e confirmou que as sugestões combinam (GH-071).
- **Medido em produção:** em 9 minutos de uso, nenhum erro. Os detalhes da prévia tiveram um pico de 9 ms em 62 pedidos.
- **Próximo passo:** a conferência do outro responsável e um teste em celular de verdade.

## 31/12/2026: Trailer certo em qualquer posição (GH-078)

- **Causa:** o servidor lia só o primeiro vídeo dos destaques da Steam. O Far Cry 3 não tem destaques, e os três trailers dele ficavam de fora.
- **Feito:** todos os vídeos são avaliados pelo título. Vale para a visão geral e a Loja.
- **Validações:** em 511 jogos, 19 que apareciam sem trailer passaram a ter, e nenhum com vídeo ficou sem. Far Cry 3, Skyrim, Hotline Miami e Cyberpunk 2077 tocaram o vídeo escolhido no navegador. Com o primeiro bloqueado, o segundo assumiu.
- **Limite:** a escolha depende do título dado pelo estúdio. Em jogos com muitos lançamentos, pode vencer o de uma expansão.
- **Próximo passo:** publicar, com o ok de um dos responsáveis.

## 31/12/2026: Trailer nos destaques da Loja (GH-079)

- **Feito:** os destaques do topo da Loja tocam o trailer no próprio banner, com o mouse ou o foco do teclado ali.
- **Validações:** os cinco destaques em quatro larguras, de 789 a 2560 px: vídeo inteiro, um por vez, sem mudar a altura da página.
- **Preços:** o "R$ 0,00" do Skyrim era só da demonstração local, que não preenchia o preço cheio. No código do site, 149 de 150 jogos pagos bateram com a página da Steam. O outro, Grounded, tem um pacote mais barato que o jogo sozinho, e o site mostra o menor preço.
- **Próximo passo:** publicar, com o ok de um dos responsáveis.

## 31/12/2026: Publicação dos trailers (GH-078 e GH-079)

- **Feito:** site 0.1.83 publicado, versão `53c303c5` na Cloudflare, com autorização de um dos responsáveis. Sem migration.
- **Validações:** páginas no ar iguais ao build e API fechada sem entrada. No site publicado, o trailer do Far Cry 3 tocou no destaque e na fileira, com os vídeos reais da Steam e uma conta inventada só no navegador do teste.
- **Não comprovado:** o uso com contas reais e em um celular de verdade.
- **Próximo passo:** abrir a Loja com uma conta real e acompanhar o processamento dos detalhes da prévia.

## 31/12/2026: Novo visual dos destaques da Loja (GH-080)

- **Feito:** banner com arte à esquerda e informações à direita, desconto como maior destaque, botão da Steam sólido e miniaturas centralizadas, sem setas. Recomendações, preços e dados da Steam não mudaram.
- **Validações:** os cinco destaques em seis larguras, de 390 a 2560 px: sem corte, sem rolagem lateral da página e sem mudar a altura.
- **Achado:** os trailers curtos da Steam têm proporções diferentes. Os mais largos que 16:9 aparecem inteiros, com a arte escurecida em cima e embaixo.
- **Limite:** a descrição do destaque à vista pede os detalhes do jogo ao abrir a Loja, uma consulta a mais por visita.
- **Próximo passo:** publicar, com o ok de um dos responsáveis.

## 31/12/2026: Publicação do novo visual dos destaques (GH-080)

- **Feito:** site 0.1.85 publicado, versão `5452417a` na Cloudflare, com autorização de um dos responsáveis. Sem migration.
- **Validações:** páginas no ar iguais ao build e API fechada sem entrada. No site publicado, com uma conta inventada só no navegador do teste: trailer real tocando no destaque e na fileira, cinco capas sem setas e nenhuma rolagem lateral da página de 390 a 2560 px.
- **Medição:** a tarefa periódica usou de 4 a 11 ms de processamento, para um limite de 10 ms, sem erro. Se passar do limite com frequência, convém dividi-la em partes menores.
- **Não comprovado:** o uso com contas reais e em um celular de verdade.
- **Próximo passo:** conferir a Loja com as contas dos responsáveis e seguir para as outras abas.

## 31/12/2026: Menos pausas por autorização (GH-081)

- **Feito:** o hook recusa `git checkout` e `npx` com a alternativa, em vez de esperar, e fecha quatro brechas. As liberações ficaram em um trecho separado, para aplicação manual.
- **Achado:** os pedidos vinham do hook. O maior grupo, 46 de 108, era o resumo no fim da resposta, que só muda a tela do aplicativo.
- **Validações:** as regras antiga e nova foram comparadas em 610 chamadas reais e nos exemplos dos testes, e nenhuma ficou mais fraca. O trecho manual foi testado em uma cópia.
- **Não comprovado:** o efeito em uma sessão nova, no outro computador e fora do modo automático.
- **Próximo passo:** aplicar o trecho e conferir nos dois computadores.

## 01/01/2027: Volta ao produto

- **Feito:** fim da campanha pela conquista (GH-082), página Família com Jogos Bestas e a lista da família dentro da Biblioteca (GH-083), Histórico enxuto (GH-086), visão geral como central (GH-084), depois trocada pelo Início como vitrine das outras abas (GH-087), estado do jogo pelo botão direito na Biblioteca e no Início (GH-088), rankings da Loja e acertos dos destaques e das ofertas (GH-085).
- **Validações:** lint, formatação, typecheck, testes unitários e do servidor, build e testes e2e em computador e celular. Telas conferidas em 390, 1440 e 2560 px, com lojas reais e uma família fictícia.
- **Decisões:** D-036 e D-037. A D-037 espera a confirmação dos dois.
- **Não comprovado:** contas e família reais, e o processamento na Cloudflare.
- **Publicado:** site 0.1.88, com autorização, depois da migration `0010`. As páginas respondem, e a API recusa quem não entrou.
- **Conferido com uma conta real:** as cinco abas abriram sem erro. Até 6 ms por pedido, com um pico de 11 ms em `/api/local`, a vigiar. O Histórico mostrava programas entre os jogos: corrigido na GH-089.
- **Publicado depois:** site 0.1.90, com autorização, sem migration. O Histórico e as instalações recentes mostram só jogos.
- **"Finalizados" com dados reais:** 176 jogos lidos sem falha. Faltavam campanhas que a Steam descreve sem dizer que é o fim, e o Rocket League entrava por engano. Corrigido na GH-090, com a D-038.
- **Publicado depois:** site 0.1.92 e migration `0011`, com autorização.
- **Auditoria dos zerados (GH-091):** cinco jogos apontados por um dos responsáveis, com quatro causas: fila de leitura, descrição que não fala do fim, nenhum sinal na Steam e jogo retirado da biblioteca na GH-068. Regras testadas em 190 jogos. Decisão em D-039.
- **Validações da GH-091:** lint, formatação, typecheck, 405 testes, build e e2e em computador e celular; migration conferida em um banco local com dados; telas conferidas com a biblioteca de uma conta real. Não publicada.
- **Publicado depois:** site 0.1.94 e migration `0012`, com autorização. Antes, a migration foi testada em uma cópia local com os dados reais: nada existente mudou. Um jogo retirado na GH-068 voltou à biblioteca, a pedido, a partir da cópia de segurança.
- **Próximo passo:** conferir os zerados depois da nova leitura, testar em um celular e os dois confirmarem a D-037.

## 01/01/2027: Correções das conquistas e escolha de quem vai jogar (GH-037, GH-092)

- **Feito:** o trabalho preparado em paralelo foi comparado com a `main`. Início e jogos finalizados já estavam resolvidos nela, de forma mais completa, e foram deixados de fora. Entraram três correções das conquistas e a seção "Para jogar juntos".
- **Conquistas:** uma falha passageira da Steam congelava o progresso até a pessoa jogar de novo; um jogo que ganhava conquistas novas continuava com a contagem antiga; e a página dizia não haver tempo em jogo cujo tempo só a família informa. Falha volta à fila no dia seguinte, e todo jogo jogado é relido a cada 30 dias.
- **Achado:** o Steam Replay de conta pública responde sem chave e informa a primeira vez jogado de cada jogo.
- **Não comprovado:** o uso com contas reais.
- **Publicado depois:** site 0.1.97, versão `0cbf14d8`, e migration `0013`, com autorização. Páginas no ar e API fechada sem entrada; nenhuma conta foi usada.
- **Próximo passo:** conferir "Para jogar juntos" com a família real e seguir o roteiro da GH-037 em cada conta.

## 01/01/2027: Novidades do Início paradas ao favoritar (GH-087)

- **Feito:** a versão do Início preparada em paralelo foi comparada com a `main`, que já cobre o pedido. Dela ficou só uma correção: favoritar ou marcar um jogo refazia o cálculo de gosto na hora e trocava as novidades diante da pessoa. Agora o gosto novo vale na próxima visita à página.
- **Não comprovado:** o uso com contas reais.
- **Publicado depois:** site 0.1.99, versão `5cffd013`, com autorização e sem migration. Páginas no ar e API fechada sem entrada; nenhuma conta foi usada.
- **Próximo passo:** favoritar um jogo no Início com uma conta real e conferir que as novidades ficam no lugar.

## 01/01/2027: Lista de desejos da família e novidades dos jogos (GH-097, GH-098)

- **Feito:** pesquisa de funcionalidades novas e as duas primeiras: a lista de desejos da família, na página Família, e as novidades dos jogos, no Início. Migration `0014`, que só cria tabelas.
- **Decisão:** D-040.
- **Não comprovado:** a leitura de uma lista de desejos real e o processamento na Cloudflare.
- **Próximo passo:** aplicar a migration, publicar, com autorização, e conferir com as contas reais.

## 01/01/2027: Lista de desejos própria e página Família (GH-100, GH-101)

- **Feito:** página Desejos, menu do botão direito em todo jogo do site, busca por nome, aviso automático de promoção e página Família reorganizada (GH-101). O coração e o preço desejado da primeira versão saíram antes de publicar. Migration `0015`, que só cria tabelas.
- **Decisão:** D-042. A D-041 está reservada a um trabalho em paralelo.
- **Validações:** lint, formatação, typecheck, testes, build e e2e em computador e celular. O fluxo também rodou com o servidor de verdade e preços reais da Steam, com pessoas fictícias.
- **Não comprovado:** contas reais, lista aberta na Steam e processamento na Cloudflare.
- **Próximo passo:** integrar, aplicar as migrations `0014` e `0015` e publicar, cada passo com autorização.

## 01/01/2027: Rapidez, celular e avisos (GH-095, GH-096, GH-099)

- **Feito:** as melhorias que não mexem no banco, escolhidas a partir de uma análise do projeto pedida por um dos responsáveis.
- **Achado:** a Biblioteca esperava o histórico inteiro, de 50 em 50 sessões, para somar o que o servidor já mandava somado. O destaque do Início esperava até quatro consultas à loja.
- **Achado nos testes:** no celular, a barra de baixo cobria o fim dos menus e do painel de filtros. Ela fica abaixo deles.
- **Validações:** lint, formatação, typecheck, testes unitários e do servidor, build e testes e2e em computador e celular.
- **Não comprovado:** contas reais, um celular de verdade e o processamento na Cloudflare.
- **Próximo passo:** na Loja, "Não tenho interesse", que pede uma tabela nova, depois da Lista de Desejos; em seguida, estatísticas.

## 02/01/2027: Índice por assunto na documentação

- **Feito:** `docs/INDEX.md`, que liga cada assunto às tarefas, decisões e pastas do código, com comandos para ler só a seção certa. O início de sessão passa a usá-lo quando o pedido já está definido.
- **Regra pedida por um dos responsáveis:** toda conversa consulta as "Atualizações importantes" do índice, que só é atualizado quando a mudança está na `main` e publicada no site.
- **Medido:** o que uma conversa lê no início cai de cerca de 29 mil para 19 mil caracteres quando o pedido já está definido. Sem pedido definido, fica em cerca de 31 mil, porque a situação completa é necessária.
- **Não feito:** nenhum notebook foi movido, resumido ou apagado, e nenhum plugin de memória foi instalado.
- **Não comprovado:** o uso em conversas novas, nos dois computadores.
- **Próximo passo:** atualizar o índice a cada publicação do site.

## 02/01/2027: Publicação do site 0.1.104 (GH-095 a GH-101)

- **Feito:** com autorização, as migrations `0014` e `0015` e o site 0.1.104, versão `8808db17`, com os Pull Requests 90, 91 e 92.
- **Conferido:** as seis páginas abrem, um endereço errado dá 404 e a API responde 401 sem entrada. O Início carregou com uma conta conectada, sem erros.
- **Não comprovado:** as outras páginas com contas reais, um celular de verdade e o processamento na Cloudflare.
- **Próximo passo:** os responsáveis adicionarem um jogo aos Desejos e abrirem o site no celular.
