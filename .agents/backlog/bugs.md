# Bugs e Vulnerabilidades de Segurança

> **Prioridade:** tratar antes de qualquer refatoração.

### [BUG-006] Recorrência com data de fim some da listagem

- **Arquivos:** `domain/recurrences/infra/repositories/recurrence-prisma.queries.ts`
- **Problema:** a listagem exige `endsAt` nulo, inclusive no filtro "Inativas"; uma recorrência encerrada não aparece em lugar nenhum da lista, só pelo endereço do perfil. Comportamento anterior à migração de `recurrences`, preservado nela.
- **Ação esperada:** decidir onde a recorrência encerrada aparece e ajustar a consulta.

### [BUG-008] Nome de categoria repetido é aceito

- **Arquivos:** `domain/categories/core/category-rules.ts`, `domain/categories/infra/repositories/category-prisma.repository.ts`
- **Problema:** duas categorias raiz com o mesmo nome no mesmo espaço são aceitas (achado na caracterização de `operations`, `operations/architecture.md`, estranheza 9). Vale para qualquer tela que cria categoria.
- **Ação esperada:** decidir se o nome é único por espaço (e por pai, nas subcategorias) e aplicar a regra em `domain/categories`, com spec.

### [BUG-009] Compra que cai na fatura do ano seguinte pré-seleciona a fatura errada

- **Arquivos:** `features/operation-choose-card-invoice/` (passo e leitura das faturas)
- **Problema:** quando a data da compra cai numa fatura do ano seguinte (ex.: 26/12/2026 na fatura de janeiro de 2027), o passo abre no ano da compra e pré-seleciona a primeira fatura da lista desse ano. Confirmar sem olhar grava a compra numa fatura antiga. Comportamento anterior ao redesenho de `operations`, preservado nele.
- **Ação esperada:** abrir o passo no ano da fatura em que a compra cai e pré-selecionar essa fatura, com spec.

<!-- Resolvidos em 12/2026: BUG-001 (translate-icon-search.action.ts sem sessão) e BUG-002 (páginas privadas sem checagem explícita de sessão); BUG-004 (acesso ao espaço sem conferir a situação do membro: corrigido em `SpacePolicy` e, no código novo, em `domain/space/core`); BUG-003 (`FriendshipEdge` sem migração: migração `friendship_edge` aplicada sem conversão de dados, pois o banco era só de teste, e checagens `DIR-DB-033`/`036` reativadas; 22/12/2026); BUG-007 (login não normalizava o e-mail: `trim().toLowerCase()` no `LoginSchema`, com spec; 22/12/2026); BUG-005 (seed arquivava conta antes de gravar o histórico, violando `DIR-DB-011`: corrigido com o módulo `archive-balances` e `Entry.createdAt` na data do lançamento). -->
