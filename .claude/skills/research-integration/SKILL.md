---
name: research-integration
description: Investiga a viabilidade de uma API ou serviço externo (Steam, Riot, Supabase, Vercel e outros) para o Game Hub Pragas antes de implementar. Use em tarefas de discovery ou quando surgir a dúvida "dá para obter esse dado?".
---

# Pesquisar integração

1. **Definir a pergunta.** Ligue-a a uma tarefa de `docs/BACKLOG.md` e veja o que `docs/RESEARCH.md` já responde.
2. **Consultar fontes oficiais.** Para pesquisas longas, use o subagent `integration-researcher`.
3. **Responder para cada dado desejado:**
   - Existe endpoint oficial? Qual a autenticação?
   - Depende de o perfil ser público?
   - Quais os limites de uso, os custos e os termos?
   - É recuperável do passado, coletável só daqui para frente, estimativa ou registro manual?
4. **Testar só se for necessário e autorizado.** A chave fica em `.env.local`, preenchida pela pessoa. Nunca peça para colá-la na conversa, nem a mostre em logs ou a salve em arquivos versionados.
5. **Registrar em `docs/RESEARCH.md`:** pergunta, conclusão, fatos com link e data, limitações, alternativas e o que falta confirmar. Separe fato de hipótese.
6. **Propor** ajustes no backlog. Decisões entram em `docs/DECISIONS.md` só depois de aprovadas.

Pesquisa não autoriza implementação.
