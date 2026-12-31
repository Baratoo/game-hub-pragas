# Decisões

Uma decisão substituída não é apagada: marque-a como substituída e aponte a nova.

## D-001: Monólito modular com Next.js

31/12/2026 · Aceita. Uma aplicação só é mais fácil de entender, testar e publicar. Microsserviços, Docker, Prisma e Redis ficam fora até haver necessidade comprovada e aprovação.

## D-002: Repositório público

31/12/2026 · Aceita, escolhida pelo responsável do projeto. Permite proteger a `main` e usar o GitHub Actions sem custo e serve como portfólio. Em troca, código e notebooks ficam visíveis: segredos e dados pessoais nunca entram.

## D-003: Node.js 24 LTS

31/12/2026 · Aceita, escolhida pelo responsável do projeto. A linha 22 perde suporte em abril de 2027. Versão fixada em `.nvmrc`.

## D-004: TypeScript 6 em vez de 7

31/12/2026 · Aceita. A versão 7 já existe, mas `eslint-config-next` 16.5.3 e `typescript-eslint` 8 pedem TypeScript menor que 6.1. Rever quando aceitarem a 7.

## D-005: ESLint 10

31/12/2026 · Aceita. O plano inicial previa a 9, porque três plugins usados pelo Next ainda não declaram suporte à 10. Na instalação, a 9 apareceu como obsoleta, e o modelo oficial do Next 16.5 já usa a 10. O lint foi executado com sucesso. Consequência: `pnpm peers check` mostra três avisos conhecidos (`import`, `jsx-a11y` e `react`).

## D-006: Supabase entra só quando for usado

31/12/2026 · Aceita. Instalar os pacotes sem autenticação nem banco traria dependências paradas. Entram na Fase 3.

## D-007: Skills externas copiadas para o repositório

31/12/2026 · Aceita. A cópia funciona ao clonar, fixa o conteúdo revisado e mostra mudanças no Git. O custo é atualizar manualmente ([SKILLS.md](SKILLS.md)). O Superpowers é plugin e exige instalação por pessoa.

## D-008: Next.js Best Practices pela documentação oficial

31/12/2026 · Aceita. A Vercel encerrou essa skill e passou o conteúdo para a documentação incluída no pacote `next` e para o `AGENTS.md`.

## D-009: Sem Planning with Files e Grill Me

31/12/2026 · Aceita. Repetem o que os notebooks e o Superpowers já fazem.

## D-010: Backlog em arquivo e tarefas sem dono

31/12/2026 · Aceita. O `BACKLOG.md` fica junto do código e é lido pelo Claude. Os dois podem trabalhar na mesma tarefa; branches e avisos evitam conflitos.

## D-011: Autorizações reforçadas por permissões e hook

31/12/2026 · Aceita. Instruções podem ser esquecidas; permissões e hook funcionam sempre que o Claude usa a ferramenta. Não são barreira absoluta: a proteção real da `main` é a do GitHub. O que exige confirmação mudou na D-015.

## D-012: Deploy somente manual

31/12/2026 · Aceita. Nenhum push publica o site. O `vercel.json` já desliga deploys por Git, caso o projeto seja conectado por engano.

## D-013: Pull Request sem aprovação obrigatória

31/12/2026 · Aceita. A `main` exige Pull Request e CI verde, mas não a aprovação do outro colaborador. Com só duas pessoas, a exigência pararia um sempre que o outro estivesse ausente. A revisão continua bem-vinda.

## D-014: Processo proporcional à tarefa

31/12/2026 · Aceita. Notebooks são lidos uma vez por sessão, do backlog só as tarefas relevantes, e o fluxo completo do Superpowers fica para trabalho complexo. Reduz tokens e espera sem mudar as autorizações.

## D-015: Versionamento automático após a aprovação

31/12/2026 · Aceita, pedida pelo responsável do projeto. Aprovar uma alteração autoriza branch, commit, push, Pull Request e merge com CI verde, sem confirmação a cada passo. Confirmar tudo era burocracia demais para dois amigos. A segurança vem da `main` protegida, do CI e do hook, que ainda pergunta ou bloqueia quando há risco de perder trabalho. Dependências, arquitetura, infraestrutura e deploy continuam exigindo autorização.
