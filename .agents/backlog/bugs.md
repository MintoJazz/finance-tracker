# Bugs e Vulnerabilidades de Segurança

> **Prioridade:** tratar antes de qualquer refatoração.

### [BUG-003] `FriendshipEdge` declarado no schema sem migração

- **Arquivos:** `prisma/schema/social.prisma`, `prisma/migrations/`
- **Problema:** o commit `aa6f2c7` reestruturou amizades com o model `FriendshipEdge`, mas nenhuma migração cria a tabela. `prisma migrate status` diz "up to date" (compara só os arquivos de migração) e consultas a `"FriendshipEdge"` falham com `42P01 relation does not exist`.
- **Ação esperada:** gerar a migração (`prisma migrate dev --name friendship-edge`) e conferir a conversão dos dados de `Friendship` existentes. Até lá, as checagens `DIR-DB-033` e `DIR-DB-036` de `prisma/invariants/` ficam puladas com referência a este bug.

### [BUG-006] Recorrência com data de fim some da listagem

- **Arquivos:** `domain/recurrences/infra/repositories/recurrence-prisma.queries.ts`
- **Problema:** a listagem exige `endsAt` nulo, inclusive no filtro "Inativas"; uma recorrência encerrada não aparece em lugar nenhum da lista, só pelo endereço do perfil. Comportamento anterior à migração de `recurrences`, preservado nela.
- **Ação esperada:** decidir onde a recorrência encerrada aparece e ajustar a consulta.

### [BUG-007] Login não normaliza o e-mail

- **Arquivos:** `features/login/schemas/login.schema.ts`, `domain/auth/infra/repositories/auth-prisma.queries.ts`
- **Problema:** o cadastro grava o e-mail em minúsculas, mas o login busca o texto digitado; quem escreve "Ana@teste.com" recebe "E-mail ou senha inválidos.". Anterior à migração de `auth`, preservado nela.
- **Ação esperada:** aplicar `trim().toLowerCase()` no schema do login, com spec.

<!-- Resolvidos em 12/2026: BUG-001 (translate-icon-search.action.ts sem sessão) e BUG-002 (páginas privadas sem checagem explícita de sessão); BUG-004 (acesso ao espaço sem conferir a situação do membro: corrigido em `SpacePolicy` e, no código novo, em `domain/space/core`); BUG-005 (seed arquivava conta antes de gravar o histórico, violando `DIR-DB-011`: corrigido com o módulo `archive-balances` e `Entry.createdAt` na data do lançamento). -->
