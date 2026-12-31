# Situação atual

Atualizado em 31/12/2026.

## Em que ponto estamos

**Fase 0 (Fundação).** A aplicação roda localmente com uma página inicial simples. Documentação, skills, proteções, testes e CI estão escritos. Ainda não existe commit, repositório no GitHub, banco de dados ou site publicado.

Nenhuma funcionalidade de negócio foi implementada.

## Validado neste computador

Lint, formatação, typecheck, testes unitários, build e testes e2e em tamanho de desktop e celular.

## Ainda não comprovado

- CI no GitHub: depende do primeiro push (GH-007).
- Instalação no segundo computador (GH-009).
- Subagents e Superpowers em uma sessão nova do Claude Code, e a pergunta antes de um commit (GH-004 e GH-005). O bloqueio de `.env` pelo hook e o carregamento das skills copiadas já foram vistos em uso.

## Bloqueios

GH-007 espera o repositório (GH-006). Não há bloqueio técnico conhecido.

## Próximos passos

1. GH-006: primeiro commit, repositório público, push e convite, com autorização em cada passo.
2. GH-007 e GH-008: conferir o CI e proteger a `main`.
3. GH-009: o segundo colaborador segue o README.
4. GH-010 e GH-011: começar a pesquisa da Steam.

## Pontos de atenção

- A Vercel gratuita só permite tarefas agendadas uma vez por dia. Isso limita a precisão do histórico de sessões (GH-014 e GH-021).
- O Supabase gratuito pausa o projeto após uma semana com pouca atividade.
- O TypeScript está na versão 6 de propósito (veja D-004 em [DECISIONS.md](DECISIONS.md)).
