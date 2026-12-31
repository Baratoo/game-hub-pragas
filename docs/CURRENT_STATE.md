# Situação atual

Atualizado em 31/12/2026.

## Em que ponto estamos

**Planejamento da primeira etapa.** As pesquisas da Steam terminaram. A direção está definida: site, coletor para Windows e Cloudflare (D-016 a D-018). O plano da [primeira etapa](BACKLOG.md#primeira-etapa-do-jogo-ao-site) e as propostas D-019 e D-020 aguardam aprovação. Nada dela foi implementado.

**Fase 0 (Fundação).** A aplicação roda localmente com uma página inicial simples. Documentação, skills, proteções, testes e CI estão escritos. O código está no repositório público [Baratoo/game-hub-pragas](https://github.com/Baratoo/game-hub-pragas) e o CI passou no primeiro push. Ainda não existe banco de dados ou site publicado.

Nenhuma funcionalidade de negócio foi implementada.

## Validado neste computador

Lint, formatação, typecheck, testes unitários, build e testes e2e em tamanho de desktop e celular.

## Ainda não comprovado

- Proteção da `main` na prática: as regras estão ativas no GitHub, e o merge do PR #1 ficou bloqueado até o CI passar. Falta ver a recusa de um push direto (GH-008).
- Instalação no segundo computador (GH-009).
- Subagents e Superpowers em uma sessão nova do Claude Code, e a pergunta antes de uma instalação (GH-004 e GH-005). O bloqueio de `.env` pelo hook e o carregamento das skills copiadas já foram vistos em uso.

## Bloqueios

- A primeira etapa espera a aprovação do plano. Durante ela, a conta da Cloudflare e o login precisam ser feitos por uma pessoa.
- O convite (GH-009) depende do usuário do GitHub do segundo colaborador.

## Próximos passos

1. Aprovar o plano e começar pela GH-039, na ordem do backlog.
2. GH-036: confirmar em uma sessão nova que o versionamento segue sem confirmações a cada passo.
3. GH-009: convidar o segundo colaborador, que segue o README.

## Pontos de atenção

- O registro local de sessões da Steam (`logs/gameprocess_log.txt`) pode ser cortado por ela. Convém que cada um guarde uma cópia **fora do repositório**, porque ele contém dados pessoais.
- O plano gratuito da Cloudflare dá 10 ms de processamento por requisição. Medir no primeiro deploy (GH-026).
- Ainda não testado: entrar com a Steam a partir da Cloudflare e detectar uma sessão ao vivo.
- O TypeScript está na versão 6 de propósito (veja D-004 em [DECISIONS.md](DECISIONS.md)).
