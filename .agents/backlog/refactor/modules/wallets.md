# Migração: `wallets`

- **Status:** piloto
- **Ordem:** 1
- **Depende de:** fase 0 concluída

## Destino previsto

- `domain/wallets/`: `models/` (`wallet.schema.ts`, `wallet-profile.schema.ts`), `infra/` (repository, queries, mapper, mock, `instances.ts`), `ui/components/wallet-form/` (usado por `create-wallet` e `update-wallet`).
- Features de tela: `wallets-overview`, `wallet-profile`, `archived-wallets`.
- Features de operação com formulário (rota `@modal`): `create-wallet`, `update-wallet`.
- Features de operação só de confirmação (sem UI: `factory.ts`, `use-cases/`, `actions/`): `archive-wallet`, `restore-wallet` (`DEC-015`).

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

- [ ] `lastActivityAt` como `Date` passando por `formatDate`

### DIR-ARQ-006 — Retorno explícito em use cases

- [ ] 7 use cases

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [ ] `get-wallets.action`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [ ] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [ ] `@modal/(.)archived/page.tsx`, `@modal/(.)[id]/edit/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [ ] sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx` (perfil e movimentos); `notFound()` genérico sem log em `@modal/(.)[id]/edit/page.tsx`

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [ ] `page.tsx` usa `.parse()` só em `search` e não valida `page`/`pageSize`; `[id]/page.tsx` valida manualmente (`Number`/`Math.floor`) e usa `ErrorView` para `id` inválido; `@modal/(.)[id]/edit/page.tsx` usa `Number(id)` manual

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [ ] slot `@modal` duplicado em subrota (`wallets/[id]/@modal/(.)edit/page.tsx`, `wallets/[id]/@modal/default.tsx`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`, `restore`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [ ] `default.tsx` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`); `[id]/layout.tsx` renderiza `{children}{modal}`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] `page.tsx` não valida `page`/`pageSize`; `[id]/page.tsx` valida paginação/filtros manualmente sem `safeParse`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `get-wallets.action.ts` e `get-wallet-by-id.action.ts` sem `safeParse` e sem retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [ ] `"layout"` nas 4 escritas (`create`, `update`, `archive`, `restore`)

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [ ] `edit-wallet-modal/hook.ts` reutiliza `CreateWalletSchema`; `wallet-wizard/steps/basics.step.tsx` acessa `CreateWalletSchema.shape.name`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [ ] omissão de `priority: "high"` em `archived-wallets-list/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [ ] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `wallet-form/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [ ] `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [ ] hooks mortos `archive-wallet-modal/hook.ts` e `restore-wallet-modal/hook.ts`; `archived-wallets-list/index.tsx` restaura sem confirmação e chama `router.refresh()`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [ ] estado derivado inline (`isNegative`) em `wallet-list/list-item.tsx`, `wallet-actions-drawer/header.tsx`, `wallet-table/columns.tsx`, `wallet-profile/{desktop,mobile}`

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [ ] listas de arquivados (`archived-*-list/index.tsx`) com `ListItem` e botão de restaurar na própria linha. Restaurar vai para a gaveta, com confirmação (`DEC-016`). _(item compartilhado com `cards`, `wallets`, `recurrences`)_

## Notas

- **Piloto.** Ao fim, fazer a retrospectiva prevista em `plan.md` e ajustar as regras antes do próximo módulo.
- **Divergência de saldo:** a view desktop do perfil lê `profile.currentBalance` e a mobile lê `profile.amount` (item da fase 0). Resolver antes de unificar as views.
- **Desktop × mobile:** `wallet-profile/desktop/hook.ts` e `mobile/hook.ts` são ~85% iguais (mensagens, `useConfirmAction`, contextos, filtros); o card de perfil (~70 linhas) é idêntico nas duas views. Aplicar `DIR-FE-029`: hook base + delta (paginação × rolagem infinita, gaveta de filtros) e um block compartilhado para o card.
- **Arquivar/restaurar** hoje são views (`archive-wallet-modal`, `restore-wallet-modal`) renderizadas como filhas de `wallets-overview` e `wallet-profile`. No código novo, as telas chamam as actions públicas de `archive-wallet` e `restore-wallet` com o diálogo de confirmação genérico por estado local; as duas views somem (`DIR-FE-028`, `DIR-FE-015`, `DEC-015`).
- **Arestas temporárias (allowlist):** `wallet-profile` → `modules/movements` (`StatementTable`, `StatementList`, `MovementFilter`, `MovementFilterDrawer`, `StatementItemActionsDrawer`, `WalletMovementSearch`, hooks de extrato, `STATEMENT_ITEM_ACTIONS`). Somem quando `movements` migrar.
- **Restaurar na lista de arquivados:** vai para a gaveta do item, com confirmação; a linha só abre a gaveta (`DEC-016`).
- **Seed:** a Ana já cobre os estados de tela (carteira principal, secundária, reserva, dinheiro, vazia, arquivada com saldo negativo). Na reestruturação do seed, viram o módulo `ana-wallets`; acrescentar fixtures no perfil `test` para os specs de queries.
