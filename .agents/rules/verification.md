# Verificação das regras

Como as regras de `.agents/rules/` são verificadas e o estado de cada verificação. O que falta automatizar está no backlog da refatoração (`.agents/backlog/refactor/phase-0.md` e os arquivos de cada módulo).

## Como rodar

| Comando | O que faz |
| --- | --- |
| `npm run check:rules` | Checagens estáticas de arquitetura e frontend (`scripts/check-rules/checks.ts` e `boundaries.ts`) contra a allowlist `scripts/check-rules/allowlist.json`. Também valida os vínculos `Implementa:` ↔ `Implementada por:` entre os arquivos de `.agents/rules/` (`scripts/check-rules/rule-links.ts`, lendo `.agents/rules/` recursivamente), sem catraca: vínculo quebrado sempre falha. |
| `npm run check:db` | Invariantes do banco e do razão (`prisma/invariants/ledger-invariants.ts`) contra o banco de `DATABASE_URL`, com allowlist `prisma/invariants/allowlist.json`. Rodar com o seed carregado. |
| `npm run verify` | `typecheck` + `lint` + `check:rules` + `test`. |
| `npm run check:rules -- --update` / `npm run check:db -- --update` | Regrava a allowlist com as ocorrências atuais. Só para registrar legado que já existia; nunca para liberar código novo. |

### Como a catraca funciona

- Cada checagem tem um ID `<regra>/<slug>` (ex.: `DIR-FE-008/action-without-session`).
- **Ocorrência nova** (arquivo ou registro fora da allowlist) → falha. Corrija o código.
- **Item da allowlist que não ocorre mais** → falha. Remova-o da allowlist e do checklist do módulo em `.agents/backlog/refactor/modules/`. Assim a allowlist só encolhe.
- Granularidade de `check:rules`: por arquivo. Arquivo legado listado pode ser corrigido aos poucos; arquivo novo com violação falha.
- `check:db` identifica violações por chave natural quando estão na allowlist (IDs mudam a cada `db:seed`).
- Entrada com `"skip": true` pula a checagem e mostra o motivo (usado para BUG-003).
- As checagens são heurísticas de texto: pegam o padrão óbvio. O que fica de fora está como "revisão" no mapa.

## Mapa de verificação

As regras de `legacy/modules.md` (`DIR-ARQ-003` a `009`, `DIR-FE-001`, `006`, `008`, `013`, `014`, `020`) valem só para `modules/operations` (`DEC-023`); as checagens delas varrem só esse módulo.

Estados:
- **histórica**: a regra ficou sem objeto com o fim da migração; texto e ID mantidos, sem verificação ativa.
- **ativo**: verificado automaticamente, sem legado.
- **catraca**: verificado automaticamente, com legado na allowlist.
- **parcial**: há teste, mas não cobre a regra inteira.
- **revisão**: sem verificação automática viável hoje; fica no checklist de revisão.
- **pendente**: verificação definida, mas bloqueada (motivo na coluna).

`DIR-DOM-*` e `DIR-UX-*` não têm verificação própria: valem as das regras listadas em **Implementada por**. Sem regra de implementação: `DIR-DOM-011` (saldo negativo em carteira é permitido, nada a verificar), `DIR-DOM-006` (permissões por papel), `DIR-DOM-041` (arquivar parcelamento; escrita ainda mockada) e `DIR-UX-010` (sinal do valor na perspectiva da conta).

| Regra | Mecanismo | Checagem / evidência | Estado |
| --- | --- | --- | --- |
| `DIR-ARQ-001` | revisão | Paginação no servidor; sem padrão textual confiável | revisão |
| `DIR-ARQ-002` | check:rules + revisão | `DIR-ARQ-002/format-date-deprecated`; `new Date(arg)` fica em revisão (uso legítimo nas fronteiras) | catraca |
| `DIR-ARQ-003` | teste | Specs de use cases com UoW (conversão de `*DomainError` e rollback) | parcial |
| `DIR-ARQ-004` | check:rules + teste | `DIR-ARQ-004/failure-raw-error-message` | catraca |
| `DIR-ARQ-005` | check:rules + revisão | `DIR-ARQ-005/access-denied-without-warn`; formato do log em revisão | catraca |
| `DIR-ARQ-006` | check:rules | `DIR-ARQ-006/use-case-implicit-return` | catraca |
| `DIR-ARQ-007` | check:rules | Absorvida por `DIR-FE-008` (`DIR-FE-008/action-parse`) | histórica |
| `DIR-ARQ-008` | check:rules | `DIR-ARQ-008/write-use-case-without-spec`, `DIR-ARQ-008/service-without-spec`; mappers com lógica em revisão | catraca |
| `DIR-ARQ-009` | check:rules | `DIR-ARQ-009/prisma-in-unit-spec`, `DIR-ARQ-009/early-return-in-queries-spec` | catraca |
| `DIR-ARQ-010` | teste + revisão | `*.queries.spec.ts` buscando arquivado por ID (`categories`, `wallets`, `cards`) | parcial |
| `DIR-ARQ-011` | check:rules + teste + revisão | `DIR-ARQ-011/raw-sql-outside-repositories`; isolamento em `recurrence-prisma.queries.spec.ts`; `contextId` no `WHERE` em revisão de segurança | ativo |
| `DIR-ARQ-012` | check:rules | `DIR-ARQ-012/mock-import` | catraca |
| `DIR-ARQ-015` | revisão | Formato, extensão e módulo dono de cada leitura | revisão |
| `DIR-ARQ-016` | revisão | Referências só como `EntityOption`, sem rota no contrato | revisão |
| `DIR-DB-001` | schema | `Auth.partyId` é FK única e `Party.auth` é opcional no schema Prisma | ativo |
| `DIR-DB-002` | revisão | Permissões de dependente dependem de regra de papel ainda sem implementação | revisão |
| `DIR-DB-003` | check:db + check:rules + teste | `DIR-DB-003/entry-single-context`; SQL cru coberto por `DIR-ARQ-011` | ativo |
| `DIR-DB-004` | revisão | Semântica de papéis | revisão |
| `DIR-DB-005` | check:db | `DIR-DB-005/context-has-manager` | ativo |
| `DIR-DB-006` | check:db | `DIR-DB-006/member-status-dates` | ativo |
| `DIR-DB-007` | revisão | Definição de modelagem (categoria = `Balance` `CATEGORY`) | revisão |
| `DIR-DB-008` | check:db | `DIR-DB-008/category-movement-on-leaf` | ativo |
| `DIR-DB-009` | check:db | `DIR-DB-009/patrimonial-is-root` | ativo |
| `DIR-DB-010` | check:db | `DIR-DB-010/commitment-has-category-ancestor` (exclui contas de cobrança à espera de aceite) | ativo |
| `DIR-DB-011` | check:db | `DIR-DB-011/no-movement-after-removal` (2 ocorrências do seed na allowlist) | catraca |
| `DIR-DB-012` | revisão | Sem regra operacional definida | revisão |
| `DIR-DB-013` | revisão | Semântica de `endsAt` × `isActive` | revisão |
| `DIR-DB-014` | check:db | `DIR-DB-014/once-has-interval-1` | ativo |
| `DIR-DB-015` | teste | `domain/cycles/core/cycle-window.engine.spec.ts`, `recurrences/application/services/recurrence-schedule.calculator.spec.ts` | ativo |
| `DIR-DB-016` | check:db | `DIR-DB-016/months-only-yearly` | ativo |
| `DIR-DB-017` | revisão | Regra em aberto (`?` sobre obrigatoriedade em `CREDIT`) | revisão |
| `DIR-DB-018` | teste | Specs de ajuste de prazos: `installments/.../adjust-installment-deadlines.use-case.spec.ts`, `installment-prisma.repository.spec.ts`, `features/adjust-card-deadlines/.../adjust-card-deadlines.use-case.spec.ts`, `recurrences/.../adjust-recurrence-deadlines.use-case.spec.ts` | parcial |
| `DIR-DB-019` | check:db + teste | `DIR-DB-019/amount-entry-positive`; soma por data em `domain/agreements/core/agreement-ledger.spec.ts` | ativo |
| `DIR-DB-020` | schema | Não existe tabela de fatura no schema; leitura em `domain/cycles/infra/repositories/cycle-prisma.queries.integration.spec.ts` | ativo |
| `DIR-DB-021` | revisão | Estrutura de recorrências e obrigações | revisão |
| `DIR-DB-022` | check:db + teste | `DIR-DB-022/installment-under-subcategory`; escrita em `tests/integration/installment-write.integration.spec.ts` | ativo |
| `DIR-DB-023` | schema + check:db | `Movement.amount` é `Int`; sinal coerente via `DIR-DB-025/direction-matches-sign` | ativo |
| `DIR-DB-024` | check:db | `DIR-DB-024/entry-sums-zero` | ativo |
| `DIR-DB-025` | check:db | `DIR-DB-025/direction-matches-sign` (enquanto `direction` existir) | ativo |
| `DIR-DB-026` | revisão | Escolha de `DIRECT` × `TRANSFER` na escrita | revisão |
| `DIR-DB-027` | revisão | `SETTLEMENT`/`CLAIM_*` sem escrita em produção | revisão |
| `DIR-DB-028` | check:db | `DIR-DB-028/adjustment-single-movement` | ativo |
| `DIR-DB-029` | check:db + teste | `DIR-DB-029/reversal-links-original`, `DIR-DB-029/reversal-mirrors-original`; escrita em `tests/integration/installment-write.integration.spec.ts` | ativo |
| `DIR-DB-030` | revisão | Uso de `dueDate` × `competanceDate` por fluxo | revisão |
| `DIR-DB-031` | check:db | `DIR-DB-031/competence-only-null-on-transfer` | ativo |
| `DIR-DB-032` | revisão | Rateio sem escrita em produção | revisão |
| `DIR-DB-033` | check:db | `DIR-DB-033/friendship-two-edges` — pulada até BUG-003 | pendente |
| `DIR-DB-034` | check:db | `DIR-DB-034/attachment-confirmation` | ativo |
| `DIR-DB-035` | schema | `Attachment` não tem relação com `Entry` | ativo |
| `DIR-DB-036` | check:db | `DIR-DB-036/friendship-unique-pair` — pulada até BUG-003 | pendente |
| `DIR-DB-037` | revisão | Amizade sem escrita em produção | revisão |
| `DIR-DB-038` | revisão | Amizade sem escrita em produção | revisão |
| `DIR-DB-039` | revisão | Convites e `CLAIM_OPENING` sem escrita em produção | revisão |
| `DIR-DB-040` | check:db + teste | `DIR-DB-040/commitment-has-agreement`; leitura em `installment-summary.view.spec.ts` | ativo |
| `DIR-DB-041` | revisão | `SETTLEMENT` sem escrita em produção (seed e views) | revisão |
| `DIR-DB-042` | teste | `recurrences/infra/repositories/recurrence-prisma.queries.spec.ts` (exclusão de `ONCE`); falta spec do motor gerando 1 ciclo | parcial |
| `DIR-DB-043` | revisão | Cobranças sem escrita em produção; virar `check:db` quando houver | revisão |
| `DIR-DB-044` | revisão | Cobranças sem escrita em produção; virar `check:db` quando houver | revisão |
| `DIR-DB-045` | teste | `tests/integration/installment-cycle-parity.integration.spec.ts`, `domain/cycles/infra/repositories/cycle-prisma.queries.integration.spec.ts` | parcial |
| `DIR-DB-046` | teste | `domain/cycles/infra/repositories/cycle-prisma.queries.integration.spec.ts`, `domain/cycles/core/cycle-transfer-status.policy.spec.ts` | parcial |
| `DIR-DB-047` | revisão | Cobranças sem escrita em produção; virar `check:db` quando houver | revisão |
| `DIR-DB-048` | teste | `installment-prisma.repository.spec.ts` e `change-installment-category.use-case.spec.ts` | ativo |
| `DIR-DB-049` | teste | `installment-summary.view.spec.ts`, `balance-amount-prisma.queries.spec.ts`, `statement-item.mappers.spec.ts` | ativo |
| `DIR-DB-050` | schema + check:db + teste | Unicidade `agreementId` + `effectiveFrom`; `DIR-DB-050/installment-transfer-matches-rule` (parcela de fatura já paga fica de fora); escrita em `tests/integration/installment-write.integration.spec.ts` e `agreement-prisma.repository.integration.spec.ts`. A leitura de cartão e tipo pela regra vem com `installments` | ativo |
| `DIR-DB-051` | teste | Derivação no mesmo contexto em `domain/cycles`; escrita entre contextos no redesenho de `operations` (`OPS-006`) | pendente |
| `DIR-FE-001` | check:rules | `DIR-FE-001/page-imports-action` | catraca |
| `DIR-FE-002` | revisão | Sessão, `notFound()` e log de falha dependem do fluxo | revisão |
| `DIR-FE-003` | check:rules + revisão | `DIR-FE-003/page-manual-params` | catraca |
| `DIR-FE-004` | check:rules | `DIR-FE-004/settimeout-outside-route-modal`, `DIR-FE-004/modal-slot-in-subroute` | catraca |
| `DIR-FE-005` | pendente | Glob de `default.tsx`/layout pass-through só depois de ler `node_modules/next/dist/docs/` | pendente |
| `DIR-FE-006` | check:rules + revisão | `DIR-FE-006/views-shared-ts` (sem objeto hoje); estrutura `desktop/`+`mobile/` em revisão | histórica |
| `DIR-FE-007` | revisão | Filtros na URL e paginação no servidor | revisão |
| `DIR-FE-008` | check:rules + revisão | `DIR-FE-008/action-without-session`, `DIR-FE-008/action-try-catch`, `DIR-FE-008/action-parse`, `DIR-FE-008/action-error-message` | catraca |
| `DIR-FE-009` | check:rules + revisão | `DIR-FE-009/revalidate-layout`; invalidação entre módulos em revisão | catraca |
| `DIR-FE-010` | check:rules + revisão | `DIR-FE-010/schema-shape` | catraca |
| `DIR-FE-011` | check:rules + revisão | `DIR-FE-011/throw-result-error`; `catch` e prioridade de toast em revisão | catraca |
| `DIR-FE-012` | revisão | Estado de envio e Skeleton | revisão |
| `DIR-FE-013` | check:rules + revisão | `DIR-FE-013/global-imports-module`; vocabulário de domínio em revisão | catraca |
| `DIR-FE-014` | revisão | Organização de menu-actions | histórica |
| `DIR-FE-015` | check:rules + revisão | `DIR-FE-015/router-refresh`, `DIR-FE-015/archive-query-param`; confirmação em revisão | catraca |
| `DIR-FE-016` | check:rules + revisão | `DIR-FE-016/archived-literal`; cores de status em revisão | catraca |
| `DIR-FE-017` | check:rules + revisão | `DIR-FE-017/date-fns-in-ui`; estado derivado em revisão | catraca |
| `DIR-FE-018` | check:rules | `DIR-FE-018/client-viewport` | catraca |
| `DIR-FE-019` | revisão | Fetch no mount; heurística textual daria muito falso positivo | revisão |
| `DIR-FE-020` | check:rules | `DIR-FE-020/deep-cross-module-ui` (sem objeto com um só módulo) | histórica |
| `DIR-FE-023` | check:rules + revisão | `DIR-FE-023/list-item-row`, `DIR-FE-023/row-without-map`, `DIR-FE-023/actions-drawer-in-module`; a distribuição do mapa em revisão | catraca |
| `DIR-FE-024` | revisão | Montagem dos vínculos no módulo de origem; caminho escrito à mão vira checagem quando `lib/routes.ts` existir | revisão |

### Regras novas (código em `domain/` e `features/`)

Checagens em `scripts/check-rules/boundaries.ts`. As marcadas como pendente valem por revisão. As regras de frontend que continuam valendo (`DIR-FE-004`, `010`, `011`, `015` a `018`, `023`) e `DIR-ARQ-002`, `011`, `012` também varrem `domain/` e `features/`.

| Regra | Mecanismo | Checagem | Estado |
| --- | --- | --- | --- |
| `DIR-ARQ-017` | check:rules + revisão | `DIR-ARQ-017/new-file-in-modules` (arquivo em `modules/` fora de `operations`) | ativo |
| `DIR-ARQ-018` | check:rules | `DIR-ARQ-018/domain-imports-feature`, `/feature-imports-infra`, `/cross-domain-import`; o sentido entre camadas do mesmo domínio fica em revisão | ativo |
| `DIR-ARQ-019` | revisão | `*.interface.ts` 1:1, `core/` vazio, mapper trivial | pendente |
| `DIR-ARQ-020` | check:rules + revisão | `DIR-FE-028/cross-feature-import` | ativo |
| `DIR-ARQ-021` | check:rules + revisão | `DIR-ARQ-021/client-imports-server`; duplicação de primitiva em revisão | ativo |
| `DIR-ARQ-022` | build + check:rules | `DIR-ARQ-022/domain-ui-imports-server`; `server-only` via `DIR-APP-005/factory-without-server-only` | ativo |
| `DIR-ARQ-023` | check:rules | `DIR-ARQ-023/new-code-imports-legacy` (arestas para `modules/operations`) | catraca |
| `DIR-ARQ-024` | check:rules | `DIR-ARQ-024/instances-cross-domain`, `DIR-ARQ-024/lib-server-domain`; dono do dado e duplicação de consulta em revisão | ativo |
| `DIR-CORE-001` | check:rules | `DIR-CORE-001/framework-in-models` | ativo |
| `DIR-CORE-002` | revisão | Reuso das primitivas de `lib/schemas/` | pendente |
| `DIR-CORE-003` | check:rules | `DIR-CORE-003/impure-core` | ativo |
| `DIR-CORE-004` | teste | Specs de `core/` com `toThrow(DomainError)` | pendente |
| `DIR-APP-001` | check:rules + teste | `DIR-APP-001/use-case-imports-infra`; spec com fakes | ativo |
| `DIR-APP-002` | tipagem + check:rules | `DIR-APP-002/failure-raw-error-message`, `/use-case-implicit-return` | ativo |
| `DIR-APP-003` | check:rules + teste + revisão | `DIR-APP-003/manual-access-boilerplate`; `lib/server/run-with-space-access.spec.ts` | ativo |
| `DIR-APP-004` | check:rules + teste | `DIR-APP-004/use-case-imports-prisma`; specs de fluxos multi-escrita | ativo |
| `DIR-APP-005` | check:rules | `DIR-APP-005/factory-without-server-only`; instâncias via `DIR-INFRA-003` | ativo |
| `DIR-APP-006` | revisão | Leitura compartilhada entre telas | pendente |
| `DIR-INFRA-001` | check:rules | `DIR-INFRA-001/write-in-queries` | ativo |
| `DIR-INFRA-002` | check:rules + revisão | `DIR-INFRA-002/prototype-method` | ativo |
| `DIR-INFRA-003` | check:rules | `DIR-INFRA-003/instance-outside-instances` | ativo |
| `DIR-INFRA-004` | revisão | Mapper trivial | pendente |
| `DIR-TRP-001` | check:rules | `DIR-TRP-001/action-imports-internals`, `/page-imports-internals` | ativo |
| `DIR-TRP-002` | check:rules | `DIR-TRP-002/action-without-session`, `/action-try-catch`, `/action-parse`, `/action-error-message`; `DIR-FE-009/revalidate-layout` | ativo |
| `DIR-FE-025` | check:rules | `DIR-FE-025/views-folder` (`views/` no plural ou subpasta em `view/`), `DIR-FE-025/layer-direction` (`components` → `blocks`/`view`, `blocks` → `view`) | ativo |
| `DIR-FE-026` | check:rules + revisão | `DIR-FE-026/component-with-data` (action ou hook de feature em `components/`); seção montada inline na view em revisão | ativo |
| `DIR-FE-027` | check:rules + revisão | `DIR-ARQ-022/domain-ui-imports-server`, `DIR-FE-028/cross-feature-import`; action em `domain/*/ui` em revisão | parcial |
| `DIR-FE-028` | check:rules | `DIR-FE-028/cross-feature-import` (libera `factory.ts` → `factory.ts` e `{view,blocks,hooks,commands}` → `actions/`, `DEC-015`) | ativo |
| `DIR-FE-029` | check:rules + revisão | `DIR-FE-029/view-shared-ts`; duplicação e `hook.ts` de repasse em revisão | ativo |
| `DIR-FE-030` | revisão | Organização de `commands/` | pendente |
| `DIR-FE-031` | check:rules | `DIR-FE-031/global-imports-domain` | ativo |
| `DIR-FE-032` | check:rules + revisão | `DIR-FE-032/state-in-view` (`useState`/`useReducer` em `view/**`); fatias em revisão | ativo |
| `DIR-TEST-001` | teste + check:rules | Vitest; `DIR-TEST-001/infra-in-unit-spec` | ativo |
| `DIR-TEST-002` | check:rules | `DIR-TEST-002/write-use-case-without-spec`, `/core-without-spec` | ativo |
| `DIR-TEST-003` | teste + check:rules | `npm run test:integration`; `DIR-TEST-003/early-return-in-integration-spec` | ativo |

## Notas de auditoria removidas das regras
- **`DIR-DB-040`**: não há tabela física de parcelas/obrigações em `prisma/schema/*.prisma` (`vw_installment_summary` é `view`). A obrigatoriedade de `Agreement` para `PAYABLE`/`RECEIVABLE`/`INSTALLMENT` não possui constraint de banco (`Balance.agreement` é opcional em `prisma/schema/account.prisma`), sendo garantida apenas na camada de aplicação/seed.
- **`DIR-DB-041`**: confirmada na leitura/views (`domain/cycles/infra/repositories/cycle-prisma.queries.ts`, `vw_entry_cycle_rule`, `vw_installment_summary`) e no seed (`prisma/seed/factories/agreement.factory.ts`, `prisma/seed/modules/ana-transactions.ts`); escrita de `SETTLEMENT` em produção ainda não implementada (nem em `modules/operations`).
