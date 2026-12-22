# Bugs e Vulnerabilidades de Segurança

> **Prioridade:** tratar antes de qualquer refatoração.

### [BUG-006] Recorrência com data de fim some da listagem

- **Arquivos:** `domain/recurrences/infra/repositories/recurrence-prisma.queries.ts`
- **Problema:** a listagem exige `endsAt` nulo, inclusive no filtro "Inativas"; uma recorrência encerrada não aparece em lugar nenhum da lista, só pelo endereço do perfil. Comportamento anterior à migração de `recurrences`, preservado nela.
- **Ação esperada:** decidir onde a recorrência encerrada aparece e ajustar a consulta.

<!-- Resolvidos em 12/2026: BUG-001 (translate-icon-search.action.ts sem sessão) e BUG-002 (páginas privadas sem checagem explícita de sessão); BUG-004 (acesso ao espaço sem conferir a situação do membro: corrigido em `SpacePolicy` e, no código novo, em `domain/space/core`); BUG-003 (`FriendshipEdge` sem migração: migração `friendship_edge` aplicada sem conversão de dados, pois o banco era só de teste, e checagens `DIR-DB-033`/`036` reativadas; 22/12/2026); BUG-007 (login não normalizava o e-mail: `trim().toLowerCase()` no `LoginSchema`, com spec; 22/12/2026); BUG-005 (seed arquivava conta antes de gravar o histórico, violando `DIR-DB-011`: corrigido com o módulo `archive-balances` e `Entry.createdAt` na data do lançamento). -->
