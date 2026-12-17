# Bugs e Vulnerabilidades de Segurança

> **Prioridade:** tratar antes de qualquer refatoração.

### [BUG-003] `FriendshipEdge` declarado no schema sem migração

- **Arquivos:** `prisma/schema/social.prisma`, `prisma/migrations/`
- **Problema:** o commit `aa6f2c7` reestruturou amizades com o model `FriendshipEdge`, mas nenhuma migração cria a tabela. `prisma migrate status` diz "up to date" (compara só os arquivos de migração) e consultas a `"FriendshipEdge"` falham com `42P01 relation does not exist`.
- **Ação esperada:** gerar a migração (`prisma migrate dev --name friendship-edge`) e conferir a conversão dos dados de `Friendship` existentes. Até lá, as checagens `DIR-DB-033` e `DIR-DB-036` de `prisma/invariants/` ficam puladas com referência a este bug.

<!-- Resolvidos em 12/2026: BUG-001 (translate-icon-search.action.ts sem sessão) e BUG-002 (páginas privadas sem checagem explícita de sessão); BUG-004 (acesso ao espaço sem conferir a situação do membro: corrigido em `SpacePolicy` e, no código novo, em `domain/space/core`); BUG-005 (seed arquivava conta antes de gravar o histórico, violando `DIR-DB-011`: corrigido com o módulo `archive-balances` e `Entry.createdAt` na data do lançamento). -->
