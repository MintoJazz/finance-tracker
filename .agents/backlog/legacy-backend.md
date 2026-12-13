# Legado de Backend / Arquitetura (`DIR-ARQ-*`)

Inventário das violações legadas às regras de `.agents/rules/architecture.md`, agrupadas por regra e por módulo.

## DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- `recurrences`: `listRecurrencesByContextId` filtra `OVERDUE`/`ACTIVE` em memória e pagina no cliente
- `installments`: `listInstallmentsByContextId` filtra `type`/`status`/`q` em memória e pagina no cliente
- `categories`: `listCategoryChildren` e `listArchivedCategories` sem `Page<T>`

## DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- `lib` (global): `lib/formatters.ts` (`formatDate` aplica `toCivilDate` em qualquer `Date`). Deprecado e em catraca: novos imports falham em `DIR-ARQ-002/format-date-deprecated` (`npm run check:rules`); remover quando a allowlist zerar
- `wallets`: `lastActivityAt` como `Date` passando por `formatDate`
- `recurrences`: `new Date(startsAt/endsAt)` em `get-recurrence-cycles.use-case.ts` e `createdAt` como `z.union([z.string(), z.date()])` em `recurrence-profile.schema.ts`
- `auth`: `birthDate` como `Date`
- `categories`: `from`/`to` como `Date`
- `cycles`: `closingDate`, `settlementDate`, `dueDate` aceitando `Date`
- `installments`: `toDay` usando `format(date, "yyyy-MM-dd")` em fuso local
- `agreements`: `startsAt`, `endsAt`, `effectiveAt`, `effectiveFrom` como `Date`

## DIR-ARQ-003 — Erro de domínio (`policies/`, `Result` e UoW)

- Nenhum conhecido (os 8 use cases com UoW já respeitam o rollback e `categories/update-category.use-case.ts` usa `CategoryPolicy` com captura no `catch`).

## DIR-ARQ-004 — Mensagem genérica para erros inesperados

- _Sem legado conhecido._

## DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- `recurrences`: `Update`, `Archive`, `Restore`, `SetActive`, `GetFormOptions`
- `categories`: todos os 10 use cases
- `installments`: `change-category`, `get-by-id`, `get-form-options`, `update-name`
- `operations`: os 3 use cases
- `storage`: `request-upload` (sem `console.warn` na negação de permissão e sem `partyId`/`contextId`)

## DIR-ARQ-006 — Retorno explícito em use cases

- `wallets`: 7 use cases
- `recurrences`: `Archive`, `Restore`, `SetActive`
- `cards`: 6 de 7 use cases
- `auth`: `login`
- `space`: `get-acess`

## DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

> Regra absorvida por `DIR-FE-008` (12/2026); o legado abaixo continua valendo para ela.

- `wallets`: `get-wallets.action`
- `recurrences`: `get-recurrences.action` sem parse; `get-recurrence-cycles.action` com `.parse` em `try/catch`
- `cards`: `get-cards.action`
- `categories`: `get-categories-tree`, `get-category-basic-info`, `get-category-children` e as 6 actions de `get-tab-content`

## DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- `wallets`
- `recurrences`
- `agreements`
- `auth`
- `cards`
- `categories`
- `cycles`
- `installments`
- `movements`
- `operations`
- `space`
- `storage`

## DIR-ARQ-009 — Isolamento de testes unitários e asserções obrigatórias em queries

- `recurrences`: `return;` precoce sem asserções em specs de queries
- `installments`: `return;` precoce sem asserções em specs de queries
- _(Nota: nenhum spec de `application/` ou mapper importa `@/lib/prisma`.)_

## DIR-ARQ-010 — Leitura de registros arquivados por ID (`removedAt`)

- _Sem legado conhecido._

## DIR-ARQ-011 — Escopo de tenant em SQL cru (`$queryRaw` / `$executeRaw`)

- Nenhum conhecido em código de produção (corrigidos `cycles` — `findCycleRulesInWindow` e `aggregateCycles`, `installments` — `listParcelsStatus` e `recurrences` — `findOverdueBalanceIds`; pendente apenas teste dedicado de isolamento cross-contexto em `recurrence-prisma.queries.spec.ts`, rastreado em `.agents/backlog/tooling.md`).

## DIR-ARQ-012 — Isolamento de `infra/mock`

- `recurrences`: rotas `@modal`, `shared.ts` e 12 arquivos de `ui/` com `import type`
- `installments`: 3 rotas `@modal` e `shared.ts`
- `operations`: `playground-view.tsx`
- `movements`: `statement-playground-view.tsx`

## DIR-ARQ-013 — Projeção de leitura por contexto no backend (View Model para componentes canônicos)

- _Sem legado conhecido._

## DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- `wallets`, `cards`, `recurrences`, `categories`: possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda)

## DIR-ARQ-015 — Identidade comum (`EntityOption`) e dois níveis (`XSummary` → `XDetails`)

- _Sem legado conhecido._ Aplicada a `wallets`, `cards`, `recurrences`, `installments`, `categories` e ao seletor de meio de pagamento de `operations` (12/2026).
- Referência de montagem única de lista e busca por ID: `hydrate`, em `wallet-prisma.queries.ts` e `installment-prisma.queries.ts`.

## DIR-ARQ-016 — Referência a outra entidade é sempre uma `EntityOption`

- _Sem legado conhecido._ `movements` e `cycles` usam `links` (`AccountLinkSchema`, em `movements/models/account-link.schema.ts`), com rótulo resolvido no mapper do contexto e `period` só para cartão (12/2026).
