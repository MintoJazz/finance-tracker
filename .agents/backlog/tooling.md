# Tooling, CI, Testes e Notas de Auditoria

Itens de automação (lint/grep/scripts em catraca), cobertura de testes, verificações pendentes de framework e notas de auditoria movidas das regras.

### Lint, grep e scripts em catraca — Backend / Arquitetura (`DIR-ARQ-*`)
- **`DIR-ARQ-001`**: grep/teste de contrato opcional checando retorno `Page<...>` em `list*` de `*.queries.ts`.
- **`DIR-ARQ-002`**: ESLint (`no-restricted-syntax` bloqueando `new Date(<argumento>)` — `NewExpression[callee.name="Date"][arguments.length>0]` — fora dos helpers de data, liberando `new Date()` sem argumentos para instantes como `removedAt = new Date()`, em modo catraca/allowlist para legado).
- **`DIR-ARQ-004`**: grep / ESLint barrando `failure(err.message)` fora de blocos `instanceof *DomainError` em `*.use-case.ts` + teste unitário simulando erro inesperado.
- **`DIR-ARQ-005`**: grep / teste de contrato verificando que todo use case que chama `spaceAccessProvider`/`getSpaceAccess` contém `console.warn`.
- **`DIR-ARQ-006`**: ESLint (`@typescript-eslint/explicit-function-return-type` ou `@typescript-eslint/explicit-module-boundary-types` em `*.use-case.ts`).
- **`DIR-ARQ-007`** _(absorvida por `DIR-FE-008`)_: ESLint / grep barrando `.parse(` em `ui/actions/*.action.ts` e exigindo `.safeParse(` em actions com filtro.
- **`DIR-ARQ-008`**: script/teste de contrato em modo catraca checando `.spec.ts` irmão em arquivos novos/modificados de `application/services/` e use cases de escrita.
- **`DIR-ARQ-009`**: ESLint (`no-restricted-imports` bloqueando `@/lib/prisma` em `application/**/*.spec.ts`) + grep contra `return` precoce antes de `assert.` em specs.
- **`DIR-ARQ-010`**: teste de integração (`*.queries.spec.ts` buscando registro arquivado por ID).
- **`DIR-ARQ-011`**: grep / ESLint sinalizando `$queryRaw` / `$executeRaw` e restringindo a `infra/repositories/`.
- **`DIR-ARQ-012`**: ESLint (`no-restricted-imports` bloqueando `**/infra/mock/**` fora de `*.spec.ts`, `*.stories.tsx` e da própria pasta `infra/mock/`).

### Lint, grep e scripts em catraca — Frontend (`DIR-FE-*`)
- **`DIR-FE-001`**: lint (`no-restricted-imports` bloqueando `**/ui/actions/**` em `app/**/page.tsx` e `app/**/layout.tsx`) ou `grep` em CI.
- **`DIR-FE-002`**: `grep` em CI com alerta para `notFound()` em `app/**/page.tsx` sem checagem do tipo de erro (bloqueio de `infra/mock` coberto por `DIR-ARQ-012`).
- **`DIR-FE-003`**: `grep` em CI bloqueando `.parse(` em `app/**/page.tsx`.
- **`DIR-FE-004`**: `grep` em CI bloqueando `setTimeout` em hooks/views de modal fora do helper global (`hooks/use-route-modal.ts`).
- **`DIR-FE-005`**: glob/script em CI bloqueando `app/(private)/*/*/@modal/**` e `default.tsx` em subrotas (ativar somente após conferir `node_modules/next/dist/docs/`).
- **`DIR-FE-006`**: glob/script em CI bloqueando `**/ui/views/**/shared.ts` e verificando `index.ts` + `desktop/` + `mobile/` em pastas de `views/`.
- **`DIR-FE-008`**: `grep` em CI bloqueando `try {`, `.parse(` e `error.message` em `modules/*/ui/actions/**`.
- **`DIR-FE-009`**: `grep` opcional em CI sinalizando `revalidatePath` apontando para prefixo diferente do módulo atual.
- **`DIR-FE-010`**: `grep` em CI bloqueando `.shape.` em `modules/*/ui/**`.
- **`DIR-FE-011`**: `grep` em CI bloqueando `throw new Error(.*\.error)` em `modules/*/ui/**` e `hooks/**`.
- **`DIR-FE-013`**: lint (`no-restricted-imports`) ou `grep` em CI bloqueando `@/modules/**` em `components/**` e `hooks/**` globais.
- **`DIR-FE-015`**: `grep` em CI sinalizando `router.refresh()` e query params `archive=`/`restore=` em `modules/*/ui/**`.
- **`DIR-FE-016`**: `grep` opcional em CI sinalizando ocorrências literais de `"Arquivada"`/`"Arquivado"` fora do componente global.
- **`DIR-FE-017`**: lint (`no-restricted-imports`) ou `grep` em CI bloqueando `date-fns` e `Intl.` em `modules/*/ui/views/**` e `modules/*/ui/components/**`.
- **`DIR-FE-018`**: `grep` opcional bloqueando `useMediaQuery`/`useIsMobile` em `modules/*/ui/**`.
- **`DIR-FE-019`**: `grep` opcional sinalizando `get*Action` dentro de `useEffect` em `modules/*/ui/**`.
- **`DIR-FE-020`**: lint (`no-restricted-imports`) ou `grep` em CI bloqueando imports profundos entre `modules/<A>/ui/**` e `modules/<B>/ui/**` (fachada `@/modules/<m>/ui`, decidida em `.agents/backlog/decisions.md#dec-001`).

### Verificação de Parallel Routes no Next.js 16 (`DIR-FE-005`)
- Conferir a documentação da versão instalada em `node_modules/next/dist/docs/` antes de ativar o glob de CI ou remover:
  - `categories/default.tsx` (slot implícito `children`);
  - `categories/@modal/{page,[...catchAll]/page}.tsx` e `(private)/@modal/{page,[...catchAll]/page}.tsx` (padrão documentado do Next.js para fechar modais interceptados ao navegar).

### Teste de isolamento cross-contexto (`DIR-ARQ-011`)
- Adicionar teste dedicado de isolamento cross-contexto em `recurrence-prisma.queries.spec.ts` cobrindo `findOverdueBalanceIds`.

### Cobertura unitária em use cases com UoW (`DIR-ARQ-003`)
- Completar a cobertura unitária dos use cases com UoW para garantir a conversão de `*DomainError` em `failure(err.message)` e o rollback na transação (grep não é garantia confiável para esta regra).

### Ambiente de teste com seed/fixture (`DIR-ARQ-009`)
- Garantir ambiente de teste com dados mínimos (fixture/seed) para `*.queries.spec.ts`, removendo os `return;` precoces sem asserções em `wallets`, `recurrences` e `installments` e falhando explicitamente quando o ambiente não tiver os dados necessários.

### Notas de auditoria removidas das regras
- **`DIR-FE-008`**: auditoria confirmou que todos os 5 Use Cases por trás das actions com `try/catch` já capturam exceções internamente; antes de remover o `try/catch` de `get-recurrence-cycles.action.ts`, trocar `.parse()` na linha 22 por `.safeParse()`, e corrigir `error.message` nos use cases `profile`/`cycles` de `recurrences` conforme `DIR-ARQ-004`.
- **`DIR-DB-040`**: não há tabela física de parcelas/obrigações em `prisma/schema/*.prisma` (`vw_installment_summary` é `view`). A obrigatoriedade de `Agreement` para `PAYABLE`/`RECEIVABLE`/`INSTALLMENT` não possui constraint de banco (`Balance.agreement` é opcional em `prisma/schema/account.prisma`), sendo garantida apenas na camada de aplicação/seed.
- **`DIR-DB-041`**: confirmada na leitura/views (`modules/cycles/infra/repositories/cycle-prisma.queries.ts`, `vw_entry_cycle_rule`, `vw_installment_summary`) e no seed (`prisma/seed/core/context.factory.ts`, `prisma/seed/scenarios/ana.scenario.ts`); escrita de `SETTLEMENT` em produção ainda não implementada em `modules/`.