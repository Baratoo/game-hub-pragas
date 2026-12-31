# Backlog

Fonte principal das tarefas. Issues do GitHub servem para problemas e ideias; quando aprovados, viram uma tarefa aqui.

**Prioridades:** P0 essencial ou bloqueador · P1 alta · P2 importante, não bloqueador · P3 melhoria ou futuro.

**Status:** Pendente · Em andamento · Em revisão · Bloqueada · Concluída.

As tarefas **não têm dono**: os dois podem trabalhar na mesma. "Em andamento" apenas avisa que há trabalho em curso; as branches mostram onde. "Concluída" exige todos os critérios verificados.

Tarefa nova usa o próximo número livre. Se os dois criarem o mesmo número em paralelo, a última a entrar na `main` é renumerada.

## Visão geral

| ID     | Tarefa                                       | Prioridade | Status     | Depende de                             |
| ------ | -------------------------------------------- | ---------- | ---------- | -------------------------------------- |
| GH-001 | Criar a aplicação base                       | P0         | Concluída  | nenhuma                                |
| GH-002 | Criar testes automatizados básicos           | P0         | Concluída  | GH-001                                 |
| GH-003 | Criar CLAUDE.md e notebooks                  | P0         | Em revisão | nenhuma                                |
| GH-004 | Instalar skills, plugin e subagents          | P0         | Em revisão | GH-001                                 |
| GH-005 | Configurar permissões e hook de proteção     | P0         | Em revisão | GH-001                                 |
| GH-006 | Publicar o repositório no GitHub             | P0         | Concluída  | GH-001, GH-002, GH-003                 |
| GH-007 | Validar o CI no GitHub                       | P0         | Concluída  | GH-006                                 |
| GH-008 | Proteger a branch main                       | P0         | Em revisão | GH-007                                 |
| GH-009 | Validar no segundo computador                | P0         | Pendente   | GH-006                                 |
| GH-035 | Avaliar MCP do GitHub e do Supabase          | P3         | Pendente   | GH-006                                 |
| GH-036 | Automatizar o versionamento                  | P0         | Em revisão | GH-008                                 |
| GH-010 | Investigar autenticação Steam                | P0         | Concluída  | GH-006                                 |
| GH-011 | Investigar biblioteca e horas jogadas        | P0         | Concluída  | GH-006                                 |
| GH-012 | Investigar conquistas                        | P1         | Em revisão | GH-011                                 |
| GH-013 | Investigar informações e capas dos jogos     | P1         | Concluída  | GH-011                                 |
| GH-014 | Investigar histórico e sessões               | P1         | Concluída  | GH-011                                 |
| GH-015 | Investigar amigos e família Steam            | P2         | Concluída  | GH-010                                 |
| GH-016 | Investigar serviço local de sessões          | P3         | Concluída  | GH-014                                 |
| GH-037 | Confirmar a API da Steam com uma chave real  | P1         | Pendente   | GH-011, GH-012                         |
| GH-038 | Investigar arquitetura desktop ou híbrida    | P1         | Concluída  | GH-014, GH-016                         |
| GH-017 | Consolidar o discovery                       | P0         | Em revisão | GH-010, GH-011, GH-012, GH-013, GH-014 |
| GH-018 | Definir o MVP                                | P0         | Pendente   | GH-017                                 |
| GH-019 | Definir a estratégia de autenticação         | P0         | Pendente   | GH-010, GH-018                         |
| GH-020 | Modelar os dados                             | P0         | Pendente   | GH-018                                 |
| GH-021 | Definir a sincronização                      | P0         | Pendente   | GH-014, GH-018                         |
| GH-022 | Implementar autenticação                     | P0         | Pendente   | GH-019, GH-020                         |
| GH-023 | Vincular a conta Steam                       | P0         | Pendente   | GH-022                                 |
| GH-024 | Mostrar a biblioteca pessoal                 | P0         | Pendente   | GH-021, GH-023                         |
| GH-025 | Registrar o status pessoal dos jogos         | P1         | Pendente   | GH-024                                 |
| GH-026 | Preparar a primeira publicação               | P1         | Pendente   | GH-022                                 |
| GH-027 | Criar a linha do tempo e as sessões          | P1         | Pendente   | GH-024                                 |
| GH-028 | Registrar anotações, avaliações e conquistas | P1         | Pendente   | GH-012, GH-025                         |
| GH-029 | Criar estatísticas pessoais                  | P2         | Pendente   | GH-027                                 |
| GH-030 | Investigar as APIs da Riot                   | P2         | Pendente   | GH-017                                 |
| GH-031 | Integrar League of Legends                   | P2         | Pendente   | GH-022, GH-030                         |
| GH-032 | Integrar Valorant                            | P3         | Pendente   | GH-022, GH-030                         |
| GH-033 | Criar experiências compartilhadas            | P3         | Pendente   | GH-015, GH-027                         |
| GH-034 | Criar retrospectivas                         | P3         | Pendente   | GH-029                                 |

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

### GH-009: Validar no segundo computador

Convidar o segundo colaborador, clonar e seguir somente o README. Não bloqueia as pesquisas da Fase 1.

Prioridade: P0 · Status: Pendente · Depende de: GH-006

- [ ] Segundo colaborador convidado
- [ ] Aplicação e testes rodam
- [ ] Superpowers instalado
- [ ] Claude Code explica o projeto e recomenda a próxima tarefa sem o prompt inicial
- [ ] Dúvidas encontradas viraram correções no README

### GH-035: Avaliar MCP do GitHub e do Supabase

Decidir se trazem ganho sobre as ferramentas de linha de comando.

Prioridade: P3 · Status: Pendente · Depende de: GH-006

- [ ] Permissões mínimas definidas
- [ ] Decisão registrada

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

Teste pontual das dúvidas listadas em RESEARCH.md. Precisa de autorização e de uma chave preenchida pela própria pessoa em .env.local. Recomendado antes de fechar o MVP (GH-018).

Prioridade: P1 · Status: Pendente · Depende de: GH-011, GH-012

- [ ] Campos de datas conferidos com a chave do dono e com a de outra pessoa
- [ ] Respostas de perfil privado, de jogos da família e do Steam Replay registradas
- [ ] RESEARCH.md atualizado, sem chave, SteamID ou dados pessoais

### GH-038: Investigar arquitetura desktop ou híbrida

O que os arquivos locais da Steam oferecem e se vale ter um programa no computador. A escolha fica para GH-018.

Prioridade: P1 · Status: Concluída · Depende de: GH-014, GH-016

- [x] Arquivos locais examinados, sem credenciais nem dados pessoais publicados
- [x] Recuperação de sessões anteriores medida contra o tempo oficial
- [x] Projetos existentes, Delphi e sincronização avaliados
- [x] Arquiteturas web, desktop e híbrida comparadas

### GH-017: Consolidar o discovery

Reunir conclusões e propor o que é viável.

Prioridade: P0 · Status: Em revisão · Depende de: GH-010, GH-011, GH-012, GH-013, GH-014

- [x] Tabela dado, viabilidade e origem publicada em RESEARCH.md
- [ ] Escopo e roadmap revisados pelos dois

## Fase 2: Definição do MVP

### GH-018: Definir o MVP

Escolher as funcionalidades da primeira versão e seus critérios de aceitação.

Prioridade: P0 · Status: Pendente · Depende de: GH-017

- [ ] Lista aprovada pelos dois
- [ ] Tarefas da Fase 3 com critérios verificáveis

### GH-019: Definir a estratégia de autenticação

Login no site e vínculo com a Steam.

Prioridade: P0 · Status: Pendente · Depende de: GH-010, GH-018

- [ ] Decisão registrada com alternativas
- [ ] Isolamento entre usuários descrito

### GH-020: Modelar os dados

Tabelas, relações, origem dos dados e RLS.

Prioridade: P0 · Status: Pendente · Depende de: GH-018

- [ ] Modelo aprovado
- [ ] Política de acesso definida por tabela
- [ ] Crescimento estimado contra o limite de 500 MB

### GH-021: Definir a sincronização

Quando e como buscar dados dentro dos limites gratuitos.

Prioridade: P0 · Status: Pendente · Depende de: GH-014, GH-018

- [ ] Frequência viável com cron diário
- [ ] Tratamento de falhas e de limites de API definido

## Fase 3: Primeira versão funcional

Daqui em diante as tarefas são propositalmente amplas. Serão detalhadas em GH-018.

### GH-022: Implementar autenticação

Entrar e sair, com sessão segura.

Prioridade: P0 · Status: Pendente · Depende de: GH-019, GH-020

- [ ] Usuário não autenticado não acessa dados
- [ ] Teste comprova o isolamento entre dois usuários

### GH-023: Vincular a conta Steam

Associar uma conta Steam comprovada ao usuário.

Prioridade: P0 · Status: Pendente · Depende de: GH-022

- [ ] Não é possível vincular a conta de outra pessoa
- [ ] É possível desvincular

### GH-024: Mostrar a biblioteca pessoal

Jogos, informações e horas.

Prioridade: P0 · Status: Pendente · Depende de: GH-021, GH-023

- [ ] Dados conferem com a Steam
- [ ] Perfil privado e biblioteca vazia têm mensagem clara

### GH-025: Registrar o status pessoal dos jogos

Quero jogar, em andamento, finalizado, pausado e abandonado.

Prioridade: P1 · Status: Pendente · Depende de: GH-024

- [ ] Status salvo por usuário
- [ ] Origem manual identificada

### GH-026: Preparar a primeira publicação

Deploy manual na Vercel, com autorização específica.

Prioridade: P1 · Status: Pendente · Depende de: GH-022

- [ ] Os dois acessam o mesmo site
- [ ] Push não dispara deploy
- [ ] Variáveis secretas fora do repositório

## Fase 4: Diário gamer

### GH-027: Criar a linha do tempo e as sessões

Registros automáticos e manuais em ordem cronológica.

Prioridade: P1 · Status: Pendente · Depende de: GH-024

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

Prioridade: P2 · Status: Pendente · Depende de: GH-017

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
