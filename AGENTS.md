# AGENTS.md — FinanceTracker

## Projeto

Aplicação financeira multi-tenant com livro-razão (ledger) isolado por `FinancialContext`.
Stack: Next.js 16 (App Router), React 19, TypeScript, Prisma 7, PostgreSQL, Zod 4 e Tailwind CSS 4.

**Migração concluída (22/12/2026):** todo o código está em `domain/` + `features/`, exceto `modules/operations`, a única área legada, congelada até o redesenho (`DEC-023`). A trilha ativa é `.agents/backlog/operations/`; `.agents/backlog/refactor/` é histórico.

## Estrutura do código

- `domain/<entidade>/`: o que a entidade é — `models/` (Zod), `core/` (regra pura), `infra/` (repositórios, queries, `instances.ts`), `ui/` (peças reutilizáveis só por props).
- `features/<feature>/`: o que o usuário faz, uma pasta por operação, tela ou capacidade — `factory.ts` (única porta de entrada), `use-cases/` (`make*`), `actions/`, `view/` (uma por feature, só composição), `blocks/` (seções com estado de interface), `components/` (peças só por props), `hooks/`, `commands/`, `schemas/`. Anatomia de referência no fim de `.agents/rules/frontend/structure.md`.
- `app/`: rotas; compõe features (modais de outra feature abrem por rota `@modal`).
- `modules/operations/`: **único legado**, congelado até o redesenho (`DEC-023`). Não crie código novo aqui; o que tocar `operations` vira item em `.agents/backlog/operations/inbox.md`.
- `types/`, `lib/` (puro), `lib/server/` (I/O), `components/` e `hooks/` (globais, sem vocabulário de domínio).

Regras completas em `.agents/rules/architecture.md` (`DIR-ARQ-017` a `024`).

## Comandos

- Typecheck: `npm run typecheck` (`tsc --noEmit`)
- Lint: `npm run lint` (`eslint`)
- Testes (suíte completa): `npm test` (`test:legacy`: `tsx --test` em `modules/`, `lib/` e `scripts/`; `test:unit`: Vitest em `domain/`, `features/`, `lib/server/` e `types/`)
- Testes de integração (banco real): `npm run test:integration`
- Regras em catraca (código e vínculos entre regras): `npm run check:rules`
- Invariantes do banco/razão: `npm run check:db` _(precisa do banco com seed)_
- Tudo de uma vez: `npm run verify` (`typecheck` + `lint` + `check:rules` + `test`)
- Teste de arquivo isolado: `npx tsx --test <arquivo>` _(sem script dedicado em `package.json`)_
- Build: `npm run build` (`next build`)
- Subir o banco (`docker-compose`): **não configurado** em `package.json` _(existem apenas `npm run minio:up` e `npm run db:seed`)_

## Invariantes (nunca violar)

### Banco de Dados e Ledger (`.agents/rules/database/`)

- `DIR-DB-003` (`database/boundaries.md`): Vincule todo `Balance` a exatamente um `FinancialContext` (`contextId`); nunca misture livros-razão entre contextos.
- `DIR-DB-011` (`database/lifecycle.md`): Use soft delete (`removedAt`) em `Balance`; nunca exclua fisicamente conta com histórico nem aceite novos `Movements` em conta removida.
- `DIR-DB-018` (`database/lifecycle.md`): Nunca sobrescreva `CycleRule` histórica; crie nova regra com `effectiveFrom` ao alterar vencimento ou fechamento.
- `DIR-DB-023` (`database/semantics.md`): Armazene `Movement.amount` como inteiro assinado em centavos (`+`/`-`); nunca use ponto flutuante.
- `DIR-DB-024` (`database/integrity.md`): Para toda `Entry` com `type != ADJUSTMENT`, exija `n >= 2` `Movements` com soma algébrica exatamente igual a `0`.
- `DIR-DB-025` (`database/semantics.md`): Apure saldos exclusivamente via `SUM(Movement.amount)` no ledger; nunca altere saldo fora do razão nem use `Movement.direction` (legado) como fonte da verdade.
- `DIR-DB-029` (`database/lifecycle.md`): Mantenha o razão append-only: estorne apenas via nova `Entry` `REVERSAL` (`reversesEntryId` único) com `Movements` de sinal invertido, nunca editando ou deletando a original.

### Arquitetura (`.agents/rules/architecture.md` e `backend/`)

- `DIR-ARQ-002` (`architecture.md`): Trafegue instantes como `Date` (`formatInstant`) e datas civis como `"YYYY-MM-DD"` (`formatCivilDate`) de `lib/formatters.ts`, convertendo só na fronteira do Prisma e calculadoras puras.
- `DIR-ARQ-018` (`architecture.md`): Só `features/*/factory.ts` importa `domain/*/infra`; `domain/*` nunca importa `features/*`.
- `DIR-APP-001` (`backend/application.md`): Use case é `make*(deps)` com `Deps` tipadas por `domain/*/models`; nunca importa nada de `infra/`, nem `import type`.
- `DIR-APP-003` (`backend/application.md`): Use cases com acesso ao espaço usam `runWithSpaceAccess`; erro inesperado vira `failure` genérica, nunca `error.message`.
- `DIR-APP-004` (`backend/application.md`): Transação só pelo port `runInTransaction` recebido nas `Deps`; nenhum tipo do Prisma em use case.
- `DIR-ARQ-010` (`backend/infra.md`): Buscas por ID nunca filtram `removedAt` e sempre expõem `isArchived: boolean` (listagens filtram `removedAt: null` por padrão).
- `DIR-ARQ-011` (`backend/infra.md`): SQL cru (`$queryRaw`/`$executeRaw`) só existe em `infra/repositories/` e exige `contextId` obrigatório filtrado no `WHERE` com interpolação parametrizada.
- `DIR-ARQ-012` (`backend/infra.md`): Nenhum código de produção importa valores, helpers ou `import type` de `infra/mock/`.

### Transporte e Frontend (`.agents/rules/backend/transport.md` e `frontend/`)

- `DIR-TRP-001` (`backend/transport.md`): Actions e Server Pages importam da aplicação só a `factory.ts` da feature; page nunca chama Server Action.
- `DIR-FE-002` (`backend/transport.md`): Sem sessão, `redirect("/login")`; `notFound()` só para recurso inexistente; falha de carga = log + `ErrorView`; nunca fallback para mock.
- `DIR-FE-003` (`backend/transport.md`): Valide `params`/`searchParams` com `safeParse` usando `lib/schemas/route-params.schema.ts`; nunca `.parse()` nem `Number()` manual.
- `DIR-FE-028` (`frontend/structure.md`): Uma feature nunca importa UI de outra; operações de outra feature abrem por rota `@modal`.
- `DIR-FE-031` (`frontend/structure.md`): `components/` e `hooks/` globais não importam `@/domain`, `@/features` nem `@/modules`, nem usam vocabulário de domínio.

### Legado (`modules/operations`)

- Código em `modules/operations/**` segue também `.agents/rules/legacy/modules.md` (UoW, factory por módulo, fachada `index.ts`, `node:test`) até o redesenho (`DIR-ARQ-023`, `DEC-023`).

### Geral

- Nunca edite arquivos em `prisma/generated/`.

## Níveis das regras

As regras em `.agents/rules/` são atômicas, com ID estável (o ID não muda quando a regra muda de arquivo). O índice completo, com o arquivo de cada ID e qual conjunto vale para cada caminho, está em `.agents/rules/README.md`.

| Onde | Prefixo | Governa | Não pode citar |
| --- | --- | --- | --- |
| `business/domain.md` | `DIR-DOM` | O que é verdade no negócio | tabela, coluna, enum, arquivo |
| `business/ux.md` | `DIR-UX` | O que o usuário percebe em qualquer tela | componente, hook, rota, arquivo |
| `database/` | `DIR-DB`, `DIR-SEED` | Como gravar e apurar (schema, ledger, seed) | — |
| `architecture.md` | `DIR-ARQ` | Estrutura geral, dependências, fronteira com o legado | — |
| `backend/` | `DIR-CORE`, `DIR-APP`, `DIR-INFRA`, `DIR-TRP` | Núcleo, use cases e factory, acesso a dados, actions e pages | — |
| `frontend/` | `DIR-FE` | Estrutura da UI, rotas, dados no cliente, formulários, componentes | — |
| `testing.md` | `DIR-TEST` | Testes | — |
| `legacy/modules.md` | `DIR-ARQ`, `DIR-FE` | Regras que só valem para `modules/operations` | — |

Regras de implementação apontam o fato que garantem com `Implementa: DIR-DOM-xxx` / `DIR-UX-xxx`. Regra nova: se mistura níveis, divida — o fato vai para `business/` e a implementação cita o fato.

## Roteador por tarefa

| Se a tarefa envolve... | Leia |
| --- | --- |
| Significado de um conceito, estado ou valor de negócio ("o que é X") | `.agents/rules/business/domain.md` |
| Comportamento percebido pelo usuário (confirmações, feedback, mensagens) | `.agents/rules/business/ux.md` |
| Schema Prisma, migração, ledger, saldos | `.agents/rules/database/` _(siga `Implementa:` até a `DIR-DOM` só quando precisar do porquê)_ |
| Seed | `.agents/rules/database/seeding.md` |
| Onde um arquivo novo deve morar | `.agents/rules/architecture.md` (`DIR-ARQ-017`, `018`) e `frontend/structure.md` |
| Use case, factory, transação | `.agents/rules/backend/application.md` |
| Repositório, queries, mapper, `instances.ts`, SQL cru | `.agents/rules/backend/infra.md` |
| `models/`, regra pura, `EntityOption`/`XSummary`/`XDetails` | `.agents/rules/backend/core.md` |
| Server Action, Server Page, params, sessão | `.agents/rules/backend/transport.md` |
| Tela, view, block, componente, rota em `app/`, modal | `.agents/rules/frontend/` _(e `business/ux.md` para o comportamento visível)_ |
| Tela com listagem, linha de lista mobile ou gaveta de item | `business/ux.md` (`DIR-UX-011`, `DIR-UX-012`), depois `frontend/components.md` (`DIR-FE-023`) _(mapa linha × painel antes da linha)_ |
| Vínculo entre entidades na gaveta do item | `business/ux.md` (`DIR-UX-013`), depois `backend/core.md` (`DIR-ARQ-016`) e `frontend/components.md` (`DIR-FE-024`) |
| Teste | `.agents/rules/testing.md` |
| Redesenhar ou mexer em `operations` | `.agents/backlog/operations/README.md` (congelamento, inbox, plano), regras gerais + `.agents/rules/legacy/modules.md` |
| Entender como a migração foi feita (histórico) | `.agents/backlog/refactor/plan.md` e `.agents/backlog/refactor/closing.md` |
| Definir os dados de uma tela nova (contrato e mock) | `.agents/workflows/define-screen-contract.md` _(leia antes de começar)_ |
| Conectar tela/rota mockada ao backend | `.agents/workflows/connect-mock-to-backend.md` _(leia antes de começar)_ |
| Rateios, cobranças ou repasses | `business/domain.md` (`DIR-DOM-029` a `031`), depois `database/` (`DIR-DB-043`/`044`/`047`) |
| Obrigações, recorrências ou compromissos | `business/domain.md` (`DIR-DOM-013` a `024`, `036`, `037`), depois `database/` |
| Nenhuma das anteriores | Invariantes acima e `.agents/rules/README.md` |

## Referência de estrutura

`domain/wallets` e as features de carteira (`wallets-overview`, `wallet-profile`, `archived-wallets`, `create-wallet`, `update-wallet`, `archive-wallet`, `restore-wallet`) são a referência da estrutura nova, junto com as regras. O extrato de `wallet-profile` é o exemplo de leitura entre domínios; o saldo (`walletQueries`, montado no `instances.ts` com `movements`, domínio base) é o exemplo da `DIR-ARQ-024`.
Não copie a anatomia de `modules/operations` para código novo: ela é legado.

## Aviso sobre legado

> **ATENÇÃO:** Não imite cegamente o código vizinho. `modules/operations` ainda viola várias regras; a dívida dele está em `.agents/backlog/refactor/modules/operations.md` e no `reason` de `scripts/check-rules/allowlist.json` (e no campo **"Legado que viola"** de cada regra).
> Ao encontrar um padrão que contradiz uma regra, **siga a regra, não o vizinho**.
> Não refatore o legado inteiro fora do escopo: `operations` só muda no redesenho (`DEC-023`). Regras marcadas como **"código novo obrigatório, legado em catraca"** aplicam-se apenas ao código que você escrever ou alterar substancialmente.
> Em UI, os vizinhos violam várias regras FE: não copie `setTimeout` de fechamento de modal, `.parse()`/`Number()` em params, fallback para mock nem `throw` de `result.error`.

## Checklist ao terminar

- [ ] `npm run typecheck` e `npm run lint` passam sem erros.
- [ ] `npm run check:rules` passa: sem violação nova e sem item obsoleto na allowlist (corrigiu legado? remova-o de `scripts/check-rules/allowlist.json` e marque o item em `.agents/backlog/refactor/modules/operations.md`, se for dele).
- [ ] Se mexeu em schema, migração ou escrita no razão, `npm run check:db` passa.
- [ ] Nenhuma invariante foi violada no código novo ou alterado.
- [ ] Código novo está em `domain/` ou `features/`, nunca em `modules/` (`DIR-ARQ-017`); imports respeitam `DIR-ARQ-018`.
- [ ] Se mexeu em SQL cru, `contextId` está obrigatório e filtrado no `WHERE`.
- [ ] Se criou use case de escrita (ou regra em `core/` / mapper com lógica), criou o `.spec.ts` co-localizado (`DIR-TEST-002`; no legado, `DIR-ARQ-008`).
- [ ] Se criou ou alterou uma lista mobile, escreveu ou atualizou o mapa **Linha × painel** no componente de linha (`DIR-UX-012`/`DIR-FE-023`) e tudo o que está em "Só no painel" aparece na gaveta.
- [ ] Se criou ou alterou uma leitura de entidade, ela usa `EntityOption`, `XSummary` ou `XDetails` (`DIR-ARQ-015`) e as referências a outras entidades são `EntityOption` (`DIR-ARQ-016`).
- [ ] Se tocou `modules/operations`, registrou o item em `.agents/backlog/operations/inbox.md` (`DEC-023`).

---

## Regras geradas pelo Next.js (não remover os marcadores)

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
