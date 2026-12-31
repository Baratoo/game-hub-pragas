# Arquitetura

## Visão geral

Monólito modular: uma única aplicação Next.js com tela, servidor e regras de negócio em partes separadas. "Monólito" significa um só programa para instalar, testar e publicar. É o mais simples para duas pessoas.

```text
Navegador → Next.js na Vercel → Supabase (PostgreSQL e autenticação)
                              → APIs externas (Steam, Riot)
```

Hoje existe somente a aplicação Next.js local. Supabase, Vercel e APIs são planejados.

## Stack

Versões exatas em `package.json` e `pnpm-lock.yaml`.

| Tecnologia          | Versão inicial    | Para que serve                                       |
| ------------------- | ----------------- | ---------------------------------------------------- |
| Node.js / pnpm      | 24.24.0 / 12.31.0 | Executar JavaScript fora do navegador / pacotes      |
| Next.js / React     | 16.5.3 / 19.3.1   | Estrutura da aplicação / construção das telas        |
| TypeScript          | 6.0.3             | JavaScript com tipos; aponta erros antes de executar |
| Tailwind CSS        | 4.3.3             | Estilos escritos junto do componente                 |
| shadcn/ui           | 4.24.1            | Componentes copiados para o projeto                  |
| ESLint / Prettier   | 10.17.0 / 3.10.3  | Apontar problemas / padronizar a formatação          |
| Vitest / Playwright | 5.1.2 / 1.66.1    | Testes de unidades / testes no navegador             |

## Estrutura

```text
.claude/       skills, subagents, hook e permissões compartilhadas
.github/       CI e modelos de Issue e Pull Request
docs/          notebooks: a memória do projeto
src/app/       rotas e layout (App Router)
src/components/      componentes; ui/ vem do shadcn/ui
src/lib/       utilitários
supabase/      regras; futuramente, migrations
tests/unit/    testes de unidades e do hook
tests/e2e/     testes no navegador
```

`public/` será criada com o primeiro arquivo público: o Git não guarda pastas vazias.

## Onde colocar código novo

Criar cada pasta só quando houver código para ela:

| Responsabilidade   | Lugar previsto                | Regra                                                            |
| ------------------ | ----------------------------- | ---------------------------------------------------------------- |
| Páginas e rotas    | `src/app/`                    | Só monta a tela; sem regra de negócio                            |
| Módulo de negócio  | `src/features/<nome>/`        | Componentes, regras e testes do assunto juntos                   |
| Regra de negócio   | dentro do módulo              | Funções puras, testáveis sem banco ou rede                       |
| Acesso a dados     | `data.ts` do módulo           | Único lugar que consulta o banco                                 |
| Integração externa | `src/integrations/<serviço>/` | Só no servidor; valida a resposta e a converte para tipos nossos |

O sentido é um só: tela → regra → dados ou integração. Uma integração nunca importa a tela.

## Next.js neste projeto

- Componentes rodam no servidor por padrão. Use `"use client"` só com interação ou recurso do navegador.
- `cacheComponents` e `partialPrefetching` vieram ligados no modelo oficial. Conteúdo dinâmico precisa ficar dentro de `<Suspense>` ou usar `"use cache"`.
- A documentação da versão instalada está em `node_modules/next/dist/docs/`. Consulte-a antes de escrever código.
- Dados pessoais nunca entram em cache compartilhado entre usuários.

## Visual

Tema escuro único, roxo profundo com âmbar, definido por variáveis em `src/app/globals.css`. Use as cores pelos nomes (`bg-background`, `text-primary`). O besouro em pixel art é desenho próprio.

## Segurança planejada

Autenticação pelo Supabase, autorização verificada no servidor e Row-Level Security: o próprio banco recusa linhas de outro usuário. Chaves da Steam, da Riot e chaves secretas do Supabase ficam somente no servidor.

## Infraestrutura gratuita

Nada foi provisionado. Limites e fontes em [RESEARCH.md](RESEARCH.md#infraestrutura-gratuita).

| Serviço        | Uso                    | Principal limitação                                   |
| -------------- | ---------------------- | ----------------------------------------------------- |
| GitHub Free    | Código e colaboração   | Proteção de branch gratuita só em repositório público |
| GitHub Actions | CI                     | Gratuito nos runners padrão em repositório público    |
| Vercel Hobby   | Site em `*.vercel.app` | Uso não comercial, conta de uma pessoa, cron diário   |
| Supabase Free  | Banco e autenticação   | 500 MB, 2 projetos ativos e pausa por inatividade     |

**Os dois usam o mesmo site**, cada um com a própria conta na aplicação. A conta gratuita da Vercel pertence a uma pessoa, que fará os deploys.

**Deploy não é automático.** Nenhum projeto da Vercel está conectado ao GitHub e o `vercel.json` desliga deploys por Git. O plano é publicar manualmente pela CLI da Vercel, com autorização (GH-026).
