# Bugs e Vulnerabilidades de Segurança

> **Prioridade:** tratar antes de qualquer refatoração.

### [BUG-003] `FriendshipEdge` declarado no schema sem migração

- **Arquivos:** `prisma/schema/social.prisma`, `prisma/migrations/`
- **Problema:** o commit `aa6f2c7` reestruturou amizades com o model `FriendshipEdge`, mas nenhuma migração cria a tabela. `prisma migrate status` diz "up to date" (compara só os arquivos de migração) e consultas a `"FriendshipEdge"` falham com `42P01 relation does not exist`.
- **Ação esperada:** gerar a migração (`prisma migrate dev --name friendship-edge`) e conferir a conversão dos dados de `Friendship` existentes. Até lá, as checagens `DIR-DB-033` e `DIR-DB-036` de `prisma/invariants/` ficam puladas com referência a este bug.

### [BUG-004] Acesso ao espaço não confere a situação do membro

- **Arquivos:** `modules/space/infra/repositories/context-members-prisma.repository.ts`, `modules/space/application/policies/space.policy.ts`
- **Problema:** `findByContextAndParty` busca o vínculo sem filtrar `status`, e `SpacePolicy` decide só pelo papel. Um convidado pendente ou um membro removido com papel de dono, administrador ou membro recebe `canViewBalances`/`canManageBalances`. Viola `DIR-DOM-006` ("só membros ativos leem ou escrevem em um espaço").
- **Ação esperada:** exigir `status = "ACTIVE"` na busca ou na policy, com spec cobrindo pendente e removido. Na estrutura nova, a regra fica em `domain/space/core` (`DEC-014`). Item da fase 0 da refatoração.

<!-- Resolvidos em 12/2026: BUG-001 (translate-icon-search.action.ts sem sessão) e BUG-002 (páginas privadas sem checagem explícita de sessão). -->
