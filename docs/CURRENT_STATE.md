# Situação atual

Atualizado em 31/12/2026.

## Em que ponto estamos

**Fase 1 (Discovery Steam).** A pesquisa está documentada em [RESEARCH.md](RESEARCH.md#steam): a Steam informa biblioteca, horas totais e conquistas, mas não o histórico de quando jogamos. Parte desse histórico está em registros da Steam no próprio computador ([pesquisa desktop](RESEARCH.md#desktop-e-arquitetura-híbrida-gh-038)). Faltam a revisão dos dois (GH-017) e um teste com chave real (GH-037).

**Fase 0 (Fundação).** A aplicação roda localmente com uma página inicial simples. Documentação, skills, proteções, testes e CI estão escritos. O código está no repositório público [Baratoo/game-hub-pragas](https://github.com/Baratoo/game-hub-pragas) e o CI passou no primeiro push. Ainda não existe banco de dados ou site publicado.

Nenhuma funcionalidade de negócio foi implementada.

## Validado neste computador

Lint, formatação, typecheck, testes unitários, build e testes e2e em tamanho de desktop e celular.

## Ainda não comprovado

- Proteção da `main` na prática: as regras estão ativas no GitHub, e o merge do PR #1 ficou bloqueado até o CI passar. Falta ver a recusa de um push direto (GH-008).
- Instalação no segundo computador (GH-009).
- Subagents e Superpowers em uma sessão nova do Claude Code, e a pergunta antes de uma instalação (GH-004 e GH-005). O bloqueio de `.env` pelo hook e o carregamento das skills copiadas já foram vistos em uso.

## Bloqueios

A definição do MVP (GH-018) espera a revisão dos dois. O convite (GH-009) depende do usuário do GitHub do segundo colaborador.

## Próximos passos

1. GH-017: os dois revisam a pesquisa e as [decisões em aberto](DECISIONS.md#em-aberto).
2. GH-037: confirmar as dúvidas com uma chave real, com autorização.
3. GH-036: confirmar em uma sessão nova que o versionamento segue sem confirmações a cada passo.
4. GH-009: convidar o segundo colaborador, que segue o README.

## Pontos de atenção

- O registro local de sessões da Steam (`logs/gameprocess_log.txt`) pode ser cortado por ela. Convém que cada um guarde uma cópia **fora do repositório**, porque ele contém dados pessoais.
- A Vercel gratuita só permite tarefas agendadas uma vez por dia. Isso limita a precisão do histórico de sessões (GH-014 e GH-021).
- O Supabase gratuito pausa o projeto após uma semana com pouca atividade.
- O TypeScript está na versão 6 de propósito (veja D-004 em [DECISIONS.md](DECISIONS.md)).
