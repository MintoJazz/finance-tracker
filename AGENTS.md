# AGENTS.md — FinanceTracker

## Projeto

Aplicação financeira multi-tenant com livro-razão (ledger) isolado por `FinancialContext`.
Stack: Next.js 16 (App Router), React 19, TypeScript, Prisma 7, PostgreSQL, Zod 4 e Tailwind CSS 4.

## Comandos

- Typecheck: `npm run typecheck` (`tsc --noEmit`)
- Lint: `npm run lint` (`eslint`)
- Testes (suíte completa): `npm test` (`modules/`, `lib/` e `scripts/`)
- Regras em catraca (código): `npm run check:rules`
- Invariantes do banco/razão: `npm run check:db` _(precisa do banco com seed)_
- Tudo de uma vez: `npm run verify` (`typecheck` + `lint` + `check:rules` + `test`)
- Teste de arquivo isolado: `npx tsx --test <arquivo>` _(sem script dedicado em `package.json`)_
- Build: `npm run build` (`next build`)
- Subir o banco (`docker-compose`): **não configurado** em `package.json` _(existem apenas `npm run minio:up` e `npm run db:seed`)_

## Invariantes (nunca violar)

### Banco de Dados e Ledger (`.agents/rules/db.md`)

- `DIR-DB-003` (`.agents/rules/db.md`): Vincule todo `Balance` a exatamente um `FinancialContext` (`contextId`); nunca misture livros-razão entre contextos.
- `DIR-DB-011` (`.agents/rules/db.md`): Use soft delete (`removedAt`) em `Balance`; nunca exclua fisicamente conta com histórico nem aceite novos `Movements` em conta removida.
- `DIR-DB-018` (`.agents/rules/db.md`): Nunca sobrescreva `CycleRule` histórica; crie nova regra com `effectiveFrom` ao alterar vencimento ou fechamento.
- `DIR-DB-023` (`.agents/rules/db.md`): Armazene `Movement.amount` como inteiro assinado em centavos (`+`/`-`); nunca use ponto flutuante.
- `DIR-DB-024` (`.agents/rules/db.md`): Para toda `Entry` com `type != ADJUSTMENT`, exija `n >= 2` `Movements` com soma algébrica exatamente igual a `0`.
- `DIR-DB-025` (`.agents/rules/db.md`): Apure saldos exclusivamente via `SUM(Movement.amount)` no ledger; nunca altere saldo fora do razão nem use `Movement.direction` (legado) como fonte da verdade.
- `DIR-DB-029` (`.agents/rules/db.md`): Mantenha o razão append-only: estorne apenas via nova `Entry` `REVERSAL` (`reversesEntryId` único) com `Movements` de sinal invertido, nunca editando ou deletando a original.

### Arquitetura (`.agents/rules/architecture.md`)

- `DIR-ARQ-002` (`.agents/rules/architecture.md`): Trafegue instantes como `Date` (`formatInstant`) e datas civis como `"YYYY-MM-DD"` (`formatCivilDate`) de `lib/formatters.ts`, convertendo só na fronteira do Prisma e calculadoras puras.
- `DIR-ARQ-003` (`.agents/rules/architecture.md`): Lance `*DomainError` em `policies/` e dentro de `uow.run`; use `return failure(...)` fora de transação; nunca deixe `*DomainError` escapar nem retorne `failure(...)` dentro de `uow.run`.
- `DIR-ARQ-004` (`.agents/rules/architecture.md`): No `catch` de use cases, logue erros inesperados com `console.error` e retorne sempre mensagem genérica ao cliente (nunca `error.message`).
- `DIR-ARQ-010` (`.agents/rules/architecture.md`): Buscas por ID nunca filtram `removedAt` e sempre expõem `isArchived: boolean` (listagens filtram `removedAt: null` por padrão).
- `DIR-ARQ-011` (`.agents/rules/architecture.md`): SQL cru (`$queryRaw`/`$executeRaw`) só existe em `infra/repositories/` e exige `contextId` obrigatório filtrado no `WHERE` com interpolação parametrizada.
- `DIR-ARQ-012` (`.agents/rules/architecture.md`): Nenhum código de produção importa valores, helpers ou `import type` de `infra/mock/`.

### Frontend (`.agents/rules/frontend.md`)

- `DIR-FE-001` (`.agents/rules/frontend.md`): Page, layout e Server Component de carga inicial buscam dados via Factory; nunca importam `ui/actions`.
- `DIR-FE-002` (`.agents/rules/frontend.md`): Sem sessão, `redirect("/login")`; `notFound()` só para recurso inexistente; falha de carga = log + `ErrorView`; nunca fallback para mock.
- `DIR-FE-003` (`.agents/rules/frontend.md`): Valide `params`/`searchParams` com `safeParse` usando `lib/schemas/route-params.schema.ts`; nunca `.parse()` nem `Number()` manual _(código novo; legado em catraca)_.
- `DIR-FE-013` (`.agents/rules/frontend.md`): `components/` e `hooks/` globais não importam `@/modules/**` nem usam vocabulário de domínio.

### Geral

- Nunca edite arquivos em `prisma/generated/`.

## Níveis das regras

As regras em `.agents/rules/` são atômicas e agrupadas por **nível de decisão**, não por assunto. Cada nível proíbe o vocabulário do nível abaixo.

| Arquivo | Prefixo | Governa | Não pode citar |
| --- | --- | --- | --- |
| `domain.md` | `DIR-DOM` | O que é verdade no negócio | tabela, coluna, enum, arquivo |
| `ux.md` | `DIR-UX` | O que o usuário percebe em qualquer tela | componente, hook, rota, arquivo |
| `db.md` | `DIR-DB` | Como gravar e apurar (schema e ledger) | — |
| `architecture.md` | `DIR-ARQ` | Organização do backend | — |
| `frontend.md` | `DIR-FE` | Implementação da UI e server actions | — |

Regras de implementação apontam o fato que garantem com `Implementa: DIR-DOM-xxx` / `DIR-UX-xxx`. Regra nova: se mistura níveis, divida — o fato vai para `DOM`/`UX` e a implementação cita o fato.

## Roteador por tarefa

| Se a tarefa envolve...                                         | Leia                                                                                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Significado de um conceito, estado ou valor de negócio ("o que é X") | `.agents/rules/domain.md`                                                                                  |
| Comportamento percebido pelo usuário (confirmações, feedback, mensagens) | `.agents/rules/ux.md`                                                                                    |
| Schema Prisma, migração, ledger, saldos                        | `.agents/rules/db.md` _(siga `Implementa:` até a `DIR-DOM` só quando precisar do porquê)_                               |
| Use case, repositório, queries, mapper, factory                | `.agents/rules/architecture.md`                                                                                        |
| Tela, view, componente, rota em `app/`, modal, server action   | `.agents/rules/frontend.md` _(e `ux.md` para o comportamento visível)_                                                 |
| Conectar tela/rota mockada ao backend                          | `.agents/workflows/connect-mock-to-backend.md` _(leia antes de começar)_                                               |
| Feature completa                                               | `.agents/rules/domain.md`, depois `.agents/rules/db.md`, depois `.agents/rules/architecture.md`                        |
| Rateios, cobranças ou repasses                                 | `.agents/rules/domain.md` (`DIR-DOM-029` a `031`), depois `db.md` (`DIR-DB-043`/`044`/`047`)                          |
| Obrigações, recorrências ou compromissos                       | `.agents/rules/domain.md` (`DIR-DOM-013` a `024`, `036`, `037`), depois `db.md`                                      |
| Nenhuma das anteriores                                         | Invariantes acima e `modules/wallets`                                                                                  |

## Módulo de referência

Para criar módulo ou use case novo, copie a anatomia de `modules/wallets` (`models/`, `application/`, `infra/`, `ui/`).
`modules/wallets` é referência de **estrutura**, não de conformidade total: ele possui violações legadas — consulte o campo **"Legado que viola"** de cada regra antes de replicar padrões.

## Aviso sobre legado

> **ATENÇÃO:** Não imite cegamente o código vizinho. Muitos módulos ainda violam regras (listados em **"Legado que viola"** em cada diretriz).
> Ao encontrar um padrão que contradiz uma regra, **siga a regra, não o vizinho**.
> Não refatore o legado inteiro fora do escopo: regras marcadas como **"código novo obrigatório, legado em catraca"** aplicam-se apenas ao código que você escrever ou alterar substancialmente.
> Em UI, os vizinhos violam várias regras FE (ver **"Legado que viola"**): não copie `setTimeout` de fechamento de modal, `.parse()`/`Number()` em params, fallback para mock nem `throw` de `result.error`.

## Checklist ao terminar

- [ ] `npm run typecheck` e `npm run lint` passam sem erros.
- [ ] `npm run check:rules` passa: sem violação nova e sem item obsoleto na allowlist (corrigiu legado? remova-o de `scripts/check-rules/allowlist.json` e de `.agents/backlog/legacy-*.md`).
- [ ] Se mexeu em schema, migração ou escrita no razão, `npm run check:db` passa.
- [ ] Nenhuma invariante foi violada no código novo ou alterado.
- [ ] Se mexeu em SQL cru, `contextId` está obrigatório e filtrado no `WHERE`.
- [ ] Se criou use case de escrita (ou serviço puro / mapper com lógica), criou o `.spec.ts` co-localizado (`DIR-ARQ-008`).
- [ ] Se imitou um módulo vizinho, conferiu o campo **"Legado que viola"** das regras aplicáveis.

---

## Regras geradas pelo Next.js (não remover os marcadores)

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
