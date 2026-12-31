# Pesquisas

Registre pergunta, conclusão, fatos com fonte e data, limitações e o que falta confirmar. Use a skill `research-integration`.

## Infraestrutura gratuita

Consulta em 31/12/2026. Limites mudam: confira a fonte antes de decidir algo que dependa deles.

### GitHub Free

- Repositórios públicos e privados e colaboradores ilimitados; os privados têm menos recursos ([planos](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)).
- Rulesets, que protegem branches, estão disponíveis no Free somente em repositórios públicos ([rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)).
- Actions é gratuito em repositório público com runners padrão. Em privado, consome a cota mensal da conta, expressa em valor: 12 dólares no Free, com Linux padrão a 0,006 dólar por minuto, cerca de 2.000 minutos ([cobrança](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).

### Vercel Hobby

- Uso pessoal e não comercial. Inclui 100 GB de transferência, 1 milhão de requisições, 4 horas de CPU ativa, funções de até 300 segundos e 100 deploys por dia. Não tem recursos de equipe ([Hobby](https://vercel.com/docs/plans/hobby)).
- Ao exceder um limite, em geral é preciso esperar 30 dias.
- Tarefas agendadas: no máximo **uma vez por dia**, em qualquer momento da hora marcada ([cron](https://vercel.com/docs/cron-jobs/usage-and-pricing)). Outra página da Vercel cita 15 minutos para o recurso Schedules: **a verificar** em GH-021.
- Em repositório **privado** conectado, só commits do dono da conta geram deploy ([Git](https://vercel.com/docs/git)). O nosso será público e o deploy será manual.
- `git.deploymentEnabled: false` desliga deploys por Git ([configuração](https://vercel.com/docs/project-configuration/git-configuration)).

### Supabase Free

- 500 MB de banco por projeto, 50.000 usuários ativos por mês, 5 GB de tráfego de saída e 2 projetos ativos ([preços](https://supabase.com/pricing)).
- O projeto é pausado após cerca de uma semana com pouca atividade no banco. Há aviso por e-mail, e a restauração é possível por até 1 ano ([pausa](https://supabase.com/docs/guides/platform/free-project-pausing)).
- **A verificar** antes de provisionar: backups no plano gratuito e como dividir o acesso ao painel entre os dois.

### Conclusão

A infraestrutura gratuita atende dois usuários. A maior restrição é a sincronização: uma vez por dia não permite saber o horário exato das sessões. Alternativas a avaliar em GH-021: sincronizar quando o usuário abre o site, agendar pelo banco (`pg_cron`), GitHub Actions agendado ou um serviço local (GH-016).

## Steam

**Ainda não pesquisado.** Perguntas para a Fase 1:

| Pergunta                                                                    | Tarefa |
| --------------------------------------------------------------------------- | ------ |
| Como comprovar a posse da conta e integrar ao Supabase Auth?                | GH-010 |
| Quais jogos e horas são informados? O que muda com o perfil privado?        | GH-011 |
| As conquistas trazem data de desbloqueio? Quantas chamadas são necessárias? | GH-012 |
| De onde vêm capas, gêneros e categorias, e podemos usá-los?                 | GH-013 |
| Existe histórico de sessões ou só o total acumulado?                        | GH-014 |
| Amigos e biblioteca familiar são acessíveis?                                | GH-015 |

Pontos de partida oficiais: [Steam Web API](https://partner.steamgames.com/doc/webapi_overview), [autenticação](https://partner.steamgames.com/doc/features/auth) e [termos de uso](https://steamcommunity.com/dev/apiterms).

## Riot Games

Pesquisa completa em GH-030. Já confirmado no [portal](https://developer.riotgames.com/docs/portal) em 31/12/2026:

- A chave de desenvolvimento é temporária e serve para testes.
- A chave pessoal é para o próprio desenvolvedor ou uma comunidade pequena e privada, com limite de 20 requisições por segundo e 100 a cada 2 minutos, por região. Não pode ser usada em aplicação aberta ao público.

Não confirmado: se a chave pessoal dá acesso ao Valorant, até onde vai o histórico e se um site publicado, mas usado só por nós dois, se enquadra na chave pessoal.
