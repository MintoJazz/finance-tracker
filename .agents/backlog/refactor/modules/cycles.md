# Migração: `cycles`

- **Status:** não iniciado
- **Ordem:** 2
- **Depende de:** `wallets` (piloto); `space-access` da fase 0

## Destino previsto

- `domain/cycles/`: `models/`; `core/` com os serviços puros de hoje (`cycle-window.engine`, `cycle-engine.registry`, `cycle-horizon.calculator`, `cycle-summary.policy`, `cycle-transfer-status.policy`, `cycle-detail.validator`) e seus specs; `infra/` (queries, fetchers de agregação e período, `cycle-status-sql.registry`, mappers, mock); `ui/` (`cycle-list`, `cycle-table`, `cycle-navigator`, `cycle-summary`, `horizon-navigator`, `cycle-item-drawer` se for só por props, skeletons, `themes/`).
- Features: `cycle-statement` (tela e hooks), `card-invoice-options` (capacidade usada pelo seletor de fatura de `operations`).

## Pipeline

- [ ] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [ ] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [ ] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [ ] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [ ] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [ ] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [ ] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [ ] `closingDate`, `settlementDate`, `dueDate` aceitando `Date`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] validação manual de paginação/filtros sem `safeParse` em `use-cycle-movements-paginated.ts`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `get-card-invoice-options.action.ts` e `get-cycle-detail.action.ts` com validação manual

### DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- [ ] refetch no mount quando há `page > 1` ou filtros na URL em `use-wallet-movements-data.ts`, `use-cycle-movements-paginated.ts` _(item compartilhado com `movements`, `cycles`)_

## Notas

- Os serviços de `application/services/` não têm `async` nem `new Date()` implícito: já cabem em `core/` (`DIR-CORE-003`). Conferir `paginate.ts` (provavelmente vai para `lib/`).
- `get-cycle-detail.usecase.ts` tem ~12 KB: extrair o cálculo para `core/` na etapa de aplicação.
- Vem antes de `movements` porque `movement.factory.ts` importa `CyclePeriodPrismaFetcher` e `CycleRange` daqui, e o servidor de `cycles` depende só de `space`.
- **Aresta temporária:** o hook `use-cycle-movements-paginated` usa `getCycleMovementEntriesAction` de `modules/movements` até `movements` migrar.
- **Cobertura pendente:** spec do motor garantindo exatamente 1 ciclo para `ONCE` (`DIR-DB-042`, vinha de `tooling.md`).
