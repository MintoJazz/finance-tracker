# Migração: `wallets`

- **Status:** concluído (piloto, com a correção de UI de `DEC-017`)
- **Ordem:** 1
- **Depende de:** fase 0 concluída

## Destino previsto

- `domain/wallets/`: `models/` (`wallet.schema.ts`, `wallet-profile.schema.ts`), `infra/` (repository, queries, mapper, mock, `instances.ts`), `ui/components/wallet-form/` (usado por `create-wallet` e `update-wallet`).
- Features de tela: `wallets-overview`, `wallet-profile`, `archived-wallets`.
- Features de operação com formulário (rota `@modal`): `create-wallet`, `update-wallet`.
- Features de operação só de confirmação (sem UI: `factory.ts`, `use-cases/`, `actions/`): `archive-wallet`, `restore-wallet` (`DEC-015`).

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Correção da UI depois do piloto (`DEC-017`)

A migração seguiu o mapa aprovado, mas o mapa não aplicou a hierarquia `view → blocks → components`. Prompt: `../wallets-ui-correction.prompt.md`.

- [x] Checagens novas em `check:rules`: `DIR-FE-025/views-folder`, `DIR-FE-025/layer-direction`, `DIR-FE-026/component-with-data`, `DIR-FE-032/state-in-view`; renomear `DIR-FE-029/views-shared-ts` para `view-shared-ts`; `DIR-FE-028` e os globs de UI com `view/`.
- [x] `views/<nome>/` → `view/` em `wallets-overview`, `wallet-profile`, `archived-wallets`, `create-wallet`, `update-wallet`, e as rotas em `app/` apontando para os caminhos novos.
- [x] Lista mobile duplicada (`wallets-overview/blocks/wallet-list.tsx` e `archived-wallets/blocks/archived-wallets-list.tsx`) vira `domain/wallets/ui/blocks/wallet-mobile-list.tsx`, parametrizada por `actions`, `context` e `empty`.
- [x] `wallet-profile`: extrato em `blocks/statement/{desktop,mobile,types}`; card em `blocks/profile-card/`; peças do extrato em `components/` (`statement-header`, `reversed-toggle`, `filter-button`); `activeItem` e `isFilterDrawerOpen` saem da view e do hook mobile para o block; hook devolvendo fatias (`profile`, `statement`, contextos).
- [x] `wallets-overview`: busca, tabela e contador deixam de ser montados inline na view desktop; mesma revisão na mobile.
- [x] Demais views (`archived-wallets`, `create-wallet`, `update-wallet`) conferidas pelo teste da `DIR-FE-026`.
- [x] Árvore final de UI de cada feature registrada abaixo, no formato da anatomia de referência.

### Árvore final de UI

Só a UI de cada feature; servidor (`factory.ts`, `use-cases/`, `actions/`, `schemas/`) não mudou.

```
features/wallets-overview/
├── view/
│   ├── index.ts, types.ts
│   ├── desktop/{hook.ts, index.tsx}         hook = base + paginação
│   └── mobile/{hook.ts, index.tsx}          hook = base + rolagem infinita
├── blocks/wallet-list/
│   ├── desktop.tsx                          busca + tabela + contador
│   ├── mobile.tsx                           busca + contador + WalletMobileList + fim da lista
│   └── types.ts
├── components/
│   ├── wallet-search.tsx
│   ├── wallet-table/
│   ├── empty-wallet-list.tsx
│   └── load-more-footer.tsx
├── hooks/use-wallets-overview.ts            base: busca, comandos, confirmação de arquivar
└── commands/{overview.ts, list.ts, types.ts}

features/wallet-profile/
├── view/
│   ├── index.ts, types.ts
│   ├── desktop/{hook.ts, index.tsx}         hook = base + paginação
│   └── mobile/{hook.ts, index.tsx}          hook = base + rolagem infinita
├── blocks/
│   ├── profile-card/index.tsx               card do perfil (toggle de ocultar saldo)
│   └── statement/
│       ├── desktop.tsx                      coluna do extrato + filtros (encaixados no card)
│       ├── mobile.tsx                       lista + gaveta do item + gaveta de filtros
│       └── types.ts
├── components/
│   ├── statement-header.tsx
│   ├── reversed-toggle.tsx
│   ├── filter-button.tsx
│   └── profile-skeleton.tsx
├── hooks/use-wallet-profile.ts              base: filtros, comandos, confirmações
└── commands/{profile.ts, types.ts}

features/archived-wallets/
├── view/{index.ts, types.ts, desktop/index.tsx, mobile/index.tsx}   sem delta: hook base direto
├── components/empty-archived-wallets.tsx
├── hooks/use-archived-wallets.ts
└── commands/list.ts

features/create-wallet/
├── view/{index.ts, types.ts, desktop/index.tsx, mobile/index.tsx}   sem delta: hook base direto
└── hooks/use-create-wallet-modal.ts

features/update-wallet/
├── view/{index.ts, types.ts, desktop/index.tsx, mobile/index.tsx}   sem delta: hook base direto
└── hooks/use-update-wallet-modal.ts

domain/wallets/ui/
├── blocks/{wallet-mobile-list.tsx, wallet-drawer.tsx, wallet-wizard/}
├── components/{wallet-row.tsx, wallet-form/}
├── themes/balance.ts
└── messages.ts
```

`create-wallet`, `update-wallet` e `archived-wallets` não têm `blocks/` próprio: as duas primeiras são só o diálogo com `WalletForm`/`WalletWizard`, e a última compõe o block `WalletMobileList` do domain.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [x] `lastActivityAt` como `Date` passando por `formatDate`

### DIR-ARQ-006 — Retorno explícito em use cases

- [x] 7 use cases

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [x] `get-wallets.action`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [x] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [x] `@modal/(.)archived/page.tsx`, `@modal/(.)[id]/edit/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [x] sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx` (perfil e movimentos); `notFound()` genérico sem log em `@modal/(.)[id]/edit/page.tsx`

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] `page.tsx` usa `.parse()` só em `search` e não valida `page`/`pageSize`; `[id]/page.tsx` valida manualmente (`Number`/`Math.floor`) e usa `ErrorView` para `id` inválido; `@modal/(.)[id]/edit/page.tsx` usa `Number(id)` manual

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [x] slot `@modal` duplicado em subrota (`wallets/[id]/@modal/(.)edit/page.tsx`, `wallets/[id]/@modal/default.tsx`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`, `restore`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [x] `default.tsx` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`); `[id]/layout.tsx` renderiza `{children}{modal}`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [x] `page.tsx` não valida `page`/`pageSize`; `[id]/page.tsx` valida paginação/filtros manualmente sem `safeParse`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `get-wallets.action.ts` e `get-wallet-by-id.action.ts` sem `safeParse` e sem retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `"layout"` nas 4 escritas (`create`, `update`, `archive`, `restore`)

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [x] `edit-wallet-modal/hook.ts` reutiliza `CreateWalletSchema`; `wallet-wizard/steps/basics.step.tsx` acessa `CreateWalletSchema.shape.name`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] omissão de `priority: "high"` em `archived-wallets-list/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [x] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `wallet-form/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [x] `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [x] hooks mortos `archive-wallet-modal/hook.ts` e `restore-wallet-modal/hook.ts`; `archived-wallets-list/index.tsx` restaura sem confirmação e chama `router.refresh()`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [x] estado derivado inline (`isNegative`) em `wallet-list/list-item.tsx`, `wallet-actions-drawer/header.tsx`, `wallet-table/columns.tsx`, `wallet-profile/{desktop,mobile}`

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [x] listas de arquivados (`archived-*-list/index.tsx`) com `ListItem` e botão de restaurar na própria linha. Restaurar vai para a gaveta, com confirmação (`DEC-016`). _(item compartilhado com `cards`, `wallets`, `recurrences`)_

## Dívida do seed (corrigida em 17/12/2026)

- [x] A carteira arquivada nascia com `removedAt` e recebia o saldo inicial depois, violando `DIR-DB-011` (escondido pela allowlist do `check:db`). Agora `WalletInput.archivedAt` substitui `isArchived`, a carteira nasce ativa e o módulo `archive-balances`, no fim do registro, a arquiva na data informada ou no dia seguinte ao último lançamento. Os lançamentos do seed passam a gravar `createdAt` com a própria data (agora, se futura). Ver `BUG-005` em `../../bugs.md`.

## Notas

- **Piloto.** Ao fim, fazer a retrospectiva prevista em `plan.md` e ajustar as regras antes do próximo módulo.
- **Divergência de saldo:** a view desktop do perfil lê `profile.currentBalance` e a mobile lê `profile.amount` (item da fase 0). Resolver antes de unificar as views.
- **Desktop × mobile:** `wallet-profile/desktop/hook.ts` e `mobile/hook.ts` são ~85% iguais (mensagens, `useConfirmAction`, contextos, filtros); o card de perfil (~70 linhas) é idêntico nas duas views. Aplicar `DIR-FE-029`: hook base + delta (paginação × rolagem infinita, gaveta de filtros) e um block compartilhado para o card.
- **Arquivar/restaurar** hoje são views (`archive-wallet-modal`, `restore-wallet-modal`) renderizadas como filhas de `wallets-overview` e `wallet-profile`. No código novo, as telas chamam as actions públicas de `archive-wallet` e `restore-wallet` com o diálogo de confirmação genérico por estado local; as duas views somem (`DIR-FE-028`, `DIR-FE-015`, `DEC-015`).
- **Arestas temporárias (allowlist, `DIR-ARQ-023/new-code-imports-legacy`):**
  - Somem quando `movements` migrar: `domain/wallets/infra/instances.ts` (soma do saldo); em `features/wallet-profile/`: `factory.ts` (extrato), `schemas/wallet-profile-search-params.schema.ts`, `hooks/use-wallet-profile.ts` e `views/wallet-profile/{types.ts,desktop/*,mobile/*}` (componentes e hooks de extrato).
  - Some quando `operations` migrar: `features/wallet-profile/commands/profile.ts` (`operationHref`).
- **Restaurar na lista de arquivados:** vai para a gaveta do item, com confirmação; a linha só abre a gaveta (`DEC-016`).
- **Seed:** a Ana já cobre os estados de tela (carteira principal, secundária, reserva, dinheiro, vazia, arquivada com saldo negativo). Na reestruturação do seed, viram o módulo `ana-wallets`; acrescentar fixtures no perfil `test` para os specs de queries.

## Verificação no Next 16 (etapa 6, `DIR-FE-005`)

- `default.js` só é exigido para slot nomeado (e para o `children` implícito) em recarga completa. Basta o `wallets/@modal/default.tsx` da raiz; os `default.tsx` das subrotas e o `[id]/layout.tsx` pass-through foram apagados (`03-api-reference/03-file-conventions/default.md`).
- A interceptação vira um rewrite condicionado ao header `Next-Url`, e a regex desse header casa o segmento interceptador **e todos os descendentes** (`next/dist/lib/generate-interception-routes-rewrites.js`). Logo o slot da raiz intercepta `/wallets/[id]/edit` tanto da listagem quanto do perfil, e `[id]/@modal` não é necessário.
- `(.)[id]/edit` funcionaria; a rota ficou em `@modal/(...)wallets/[id]/edit`, que é a forma prescrita por `DIR-FE-004` para subrota.

## Mapa de destino

Etapa 1, **aprovada em 16/12/2026** com as propostas das dúvidas 1 a 7. Abreviações: `W/` = `modules/wallets/`, `R/` = `app/(private)/wallets/`, `D/` = `domain/wallets/`, `F/` = `features/`.

### Features

| Feature | Tipo | Conteúdo | Rota |
| --- | --- | --- | --- |
| `wallets-overview` | tela | `list-wallets`, view adaptativa, tabela, `commands/{overview,list}` | `/wallets` |
| `wallet-profile` | tela | `get-wallet-details`, extrato (só na factory, via `movements`), view adaptativa, `commands/profile` | `/wallets/[id]` |
| `archived-wallets` | tela | `list-archived-wallets`, view adaptativa (só o diálogo muda), `commands/list` | `/wallets/archived` e sheet |
| `create-wallet` | formulário (`@modal`) | `create-wallet`, view modal | `/wallets/create` |
| `update-wallet` | formulário (`@modal`) | `get-wallet`, `update-wallet`, view modal | `/wallets/[id]/edit` |
| `archive-wallet` | só confirmação (`DEC-015`) | use case, factory, action | — |
| `restore-wallet` | só confirmação (`DEC-015`) | use case, factory, action | — |

Nenhuma feature de capacidade (`DIR-APP-006`): as leituras repetidas são só consulta mais acesso.

### Domain: models e infra

| Origem | Destino |
| --- | --- |
| `W/models/wallet.schema.ts` | `D/models/wallet.schema.ts`: fica `WalletEntity`, `WalletSummary` e o `WalletFormSchema` base. `Create`/`Update`/`Archive`/`Restore` vão para `F/<op>/schemas/` |
| `W/models/wallet-details.schema.ts` | `D/models/wallet-details.schema.ts`. `GetWalletProfileSchema` é apagado junto com a action que o usava |
| `W/infra/mappers/wallet.mapper.ts` (+ spec novo) | `D/infra/mappers/` (junta tabelas e converte data, então fica) |
| `W/infra/repositories/wallet-prisma.{repository,queries}.ts` | `D/infra/repositories/`, com class fields e `DbClient` |
| `W/infra/repositories/wallet-prisma.queries.spec.ts` | `D/infra/repositories/`, em Vitest, com as fixtures `test` |
| `W/infra/factories/wallet.factory.ts` | apagar (vira `F/*/factory.ts`) |
| `W/application/interfaces/*` | apagar (`DIR-ARQ-019`) |
| — | novo `D/infra/instances.ts` (`walletRepository`, `walletQueries`, `bindWalletRepository`) |
| — | novo em `lib/schemas/`: ID numérico e data civil (`DIR-CORE-002`) |

`Destino previsto` cita `wallet-profile.schema.ts` e `infra/mock/`: o primeiro contraria `DIR-ARQ-015` (mantém `wallet-details`) e o módulo não tem mock.

### Aplicação e transporte

| Origem (`W/`) | Destino |
| --- | --- |
| `application/use-cases/get-context-wallets` | `F/wallets-overview/use-cases/list-wallets` e `F/archived-wallets/use-cases/list-archived-wallets` |
| `application/use-cases/get-wallet-profile` | `F/wallet-profile/use-cases/get-wallet-details` |
| `application/use-cases/get-wallet-by-id` | `F/update-wallet/use-cases/get-wallet` |
| `application/use-cases/{create,update,archive,restore}-wallet` | `F/<mesmo nome>/use-cases/` (+ spec) |
| `ui/actions/{create,update,archive,restore}-wallet.action` | `F/<mesmo nome>/actions/` |
| `ui/actions/get-wallets.action` | `F/wallets-overview/actions/list-wallets.action` (só a rolagem infinita usa) |
| `ui/actions/get-wallet-by-id.action` | apagar (a page chama a factory, `DIR-FE-001`) |
| `ui/actions/get-wallet-profile.action` | apagar (os dados vêm da Server Page e do `revalidatePath`, `DIR-FE-019`) |

### UI promovida para `D/ui/` (`DIR-FE-027`)

| Peça | Origem (`W/ui/components/`) | Usada por |
| --- | --- | --- |
| `components/wallet-form/` | `wallet-form/` | `create-wallet`, `update-wallet` |
| `blocks/wallet-wizard/` | `wallet-wizard/` | `create-wallet`, `update-wallet` |
| `components/wallet-row.tsx` (com o mapa linha × painel) | `wallet-list/list-item.tsx` | `wallets-overview`, `archived-wallets` |
| `blocks/wallet-drawer.tsx` (ações por props, sem default) | `wallet-actions-drawer/` | `wallets-overview`, `archived-wallets` |
| `messages.ts` (textos de confirmação e toasts) | dos hooks e modais | `wallets-overview`, `wallet-profile`, `archived-wallets` |

### UI das features

| Origem (`W/ui/`) | Destino |
| --- | --- |
| `views/wallets-overview/**` | `F/wallets-overview/views/`, com hook base em `hooks/` e deltas (paginação × rolagem) |
| `components/wallet-table/**` | `F/wallets-overview/components/` |
| `components/wallet-list/{index,empty}` | `F/wallets-overview/{blocks,components}/` |
| `menu-actions/{types,overview,list}` | `F/wallets-overview/commands/` |
| `views/wallet-profile/{index,types,desktop,mobile}` | `F/wallet-profile/views/`; hook base em `hooks/use-wallet-profile`; card do perfil em `blocks/wallet-profile-card` |
| `views/wallet-profile/hooks/use-wallet-profile-data` | apagar (inclui o recarregamento por `pathname` terminado em `/edit`) |
| `components/wallet-profile/skeletons/profile-skeleton` | `F/wallet-profile/components/` |
| `menu-actions/{profile,profile.spec}` | `F/wallet-profile/commands/` (com os próprios editar, arquivar e restaurar) |
| `menu-actions/index` | apagar (sem fachada de feature) |
| `components/archived-wallets-list` | `F/archived-wallets/blocks/` + `commands/list` (restaurar) |
| `views/create-wallet-modal/**` | `F/create-wallet/views/` |
| `views/edit-wallet-modal/**` | `F/update-wallet/views/` |
| `views/archive-wallet-modal/**`, `views/restore-wallet-modal/**` | apagar (`DEC-015`); entra o diálogo genérico |
| — | novo `components/confirm-dialog/{desktop,mobile}`: o "diálogo genérico" de `DEC-015` ainda não existe |
| — | novo `formatRelativeCivilDate` em `lib/formatters.ts` |

### Rotas

| Arquivo (`R/`) | Destino |
| --- | --- |
| `layout.tsx`, `@modal/default.tsx` | ficam |
| `page.tsx`, `archived/page.tsx`, `[id]/page.tsx` | ficam; factory da feature, `safeParse`, log |
| `create/page.tsx`, `[id]/edit/page.tsx` | ficam (compõem a tela com o modal) |
| `@modal/(.)create`, `@modal/(.)archived`, `@modal/(.)[id]/edit` | ficam; factory e view da feature |
| `@modal/(.)[id]/default.tsx`, `[id]/@modal/**`, `[id]/layout.tsx` | apagar (`DIR-FE-004`/`005`) |

As remoções da última linha dependem de conferir `node_modules/next/dist/docs/` na etapa 6. Se o `(.)[id]/edit` da raiz não interceptar a partir do perfil, usar `(...)wallets/[id]/edit`, como `recurrences`.

### Regras puras (`D/core/`)

- `wallet-balance.ts`: sinal do saldo (positivo, negativo, zero), hoje repetido em 4 lugares (`DIR-FE-017`, `DIR-DOM-011`), com spec.
- As guardas "arquivada não edita", "já arquivada" e "não está arquivada" ficam nos use cases: uma linha cada, um único uso (`DIR-ARQ-019`).
- Nenhum use case é grande o bastante para render outro `core/`.

### Arestas com outros módulos

**Saindo do código novo (allowlist, `DIR-ARQ-023`):**

| De | Para | Some com |
| --- | --- | --- |
| `D/infra/instances.ts` | `movements`: `BalanceAmountPrismaQueries` (injetada em `walletQueries`; também usada por `cards`) | `movements` |
| `F/wallet-profile/factory.ts` | `movements`: `MovementFactory` (extrato) | `movements` |
| `F/wallet-profile/{views,hooks,schemas}` | `movements/ui` e `movements/models` | `movements` |
| `F/wallet-profile/commands/profile.ts` | `operations/ui`: `operationHref` | `operations` |

`space` e sessão já têm destino novo (`domain/space`, `lib/server/session`), sem aresta.

**Consumidores que trocam de import:**

| Consumidor | Usa hoje | Passa a usar |
| --- | --- | --- |
| `operations/infra/factories/operation-options.factory.ts` | `WalletPrismaQueries` | `walletQueries` de `domain/wallets/infra/instances` |
| `operations/application/services/custody-options.service.ts` (+ spec) | `IWalletQueries`, `WalletSummary` | tipo estrutural local e `domain/wallets/models` |
| `movements/infra/factories/movement.factory.ts` | `WalletPrismaQueries` | `walletQueries` de `domain/wallets/infra/instances` |
| `R/**` | factory, actions e views do módulo | factories e views das features |

### Casos de seed

| Módulo | Perfis | Cobre |
| --- | --- | --- |
| `ana-wallets` (existente, sem mudança) | `dev`, `demo` | principal, secundária, reserva, dinheiro, sem movimento, arquivada com saldo negativo |
| `wallet-edge-cases` (novo, usuários próprios) | `dev` | visão sem nenhuma carteira e arquivados vazio; 12+ carteiras (paginação e rolagem); nome de 50 caracteres; ativa com saldo negativo; só com lançamento estornado |
| `wallet-fixtures` (novo, contexto próprio, nomes fixos em `keys.ts`) | `test`, `dev` | ativa com saldo, negativa, sem atividade, estornada, arquivada, reserva, carteira de outro contexto |

`wallet-fixtures` entra também em `dev` porque a integração usa o mesmo `DATABASE_URL`: um banco de desenvolvimento semeado já serve aos specs. Na etapa 2 os specs nascem em `node:test` e passam para Vitest na etapa 3.

### Dívida por etapa

| Etapa | Fecha |
| --- | --- |
| 2 Rede | specs de `DIR-ARQ-008` (ainda no padrão legado) |
| 3 Domain | `DIR-ARQ-002` no contrato (`lastActivityAt` passa a `"YYYY-MM-DD"`, com o ajuste mínimo na UI legada no mesmo commit) |
| 4 Aplicação | `DIR-ARQ-006`, `DIR-ARQ-008`, `DIR-ARQ-014` |
| 5 Transporte | `DIR-ARQ-007`, `DIR-FE-001`, `002`, `003`, `007`, `008`, `009` |
| 6 UI | `DIR-FE-004`, `005`, `010`, `011`, `012`, `014`, `015`, `017`, `023` |

A divergência `currentBalance` × `amount` citada nas notas já não existe no código: as duas views leem `amount`. Fechar o item em `phase-0.md` na etapa 7.

### Mudanças de comportamento previstas

- Arquivados: a linha abre a gaveta, e restaurar pede confirmação (`DEC-016`, `DIR-FE-015`).
- Perfil de carteira inexistente passa de cartão de erro para 404 (`DIR-FE-002`).
- `pageSize` na URL fica limitado a 100 (`PaginationSearchParamsSchema`).
- O toast de restaurar passa a dizer "desarquivada" em todas as telas.

### Dúvidas (com a proposta adotada se aprovado)

1. **Factories legadas de `operations` e `movements` precisam das leituras de carteira.** `DIR-ARQ-023` fala em "portas públicas" e não lista `infra/instances`. Proposta: importar `instances.ts`, como as factories novas fazem com `domain/space` (`DEC-014`). Alternativa: uma feature de capacidade só para expor as duas leituras.
2. **Soma do saldo.** `D/infra` não poderá importar `domain/movements/infra` (`DIR-ARQ-018`). Proposta: aresta temporária em `instances.ts` agora e decidir o lugar definitivo na migração de `movements` (candidato: `lib/server/`, pois `cards` também usa).
3. **"Não encontrado" no `Result`.** As regras não dizem como a page distingue recurso inexistente de falha técnica. Proposta: os `get*` devolvem `success(null)`, a page chama `notFound()`; `failure` vira log e `ErrorView`, inclusive no modal de edição (que hoje dá `notFound()` para tudo).
4. **Arquivados no desktop.** `DEC-016` não separa viewport. Proposta: linha e gaveta nos dois.
5. **Última atividade no mesmo dia**, já como data civil. Proposta: "Movimentada hoje"; nos demais dias, o texto relativo atual.
6. **Item `restore` em `menu-actions/list.ts` (`DIR-FE-014`).** A lista da visão geral nunca mostra arquivadas. Proposta: `restore` só em `archived-wallets/commands/list`.
7. **`update-wallet` × `rename-wallet` (`DIR-ARQ-014`).** O único campo é o nome. Proposta: manter `update-wallet`.

## Validação (etapa 8, 16/12/2026)

- `typecheck`, `check:rules`, `npm test` (582 no legado + 67 em Vitest), `test:integration` (10), `build`, `db:seed:reset`, `check:seed` e `check:db` passam. `lint`: 102 erros e 39 avisos, os mesmos de antes da migração.
- Telas conferidas no build de produção, em Chrome headless dirigido por script, com os usuários do seed: listagem, busca, vazio, criar e editar (modal interceptado e carga direta), arquivar e desarquivar com confirmação (tabela, gaveta, perfil, página e sheet de arquivados), rolagem infinita com 14 carteiras, "Movimentada hoje", 404 (id inválido, inexistente e de outro contexto) e erro de carga (cópia descartável do banco sem a tabela de movimentos).
- Não conferido visualmente: o `loading.tsx` do perfil.

## Retrospectiva

### Arquivos tocados por uma mudança típica

Contagem por leitura da estrutura antes e depois, sem specs e sem migração do Prisma. São estimativas, não mudanças executadas.

| Mudança | Antes | Depois | Por quê |
| --- | --- | --- | --- |
| Alterar o texto do toast ou da confirmação de arquivar | 7 (quatro hooks com o toast repetido, um hook morto, diálogo desktop e diálogo mobile) | 1 (`domain/wallets/ui/messages.ts`) | textos num lugar, diálogo genérico |
| Alterar o cartão de saldo do perfil | 2 (desktop e mobile, JSX idêntico) | 1 (`blocks/wallet-profile-card.tsx`) | block compartilhado |
| Acrescentar um campo editável à carteira | ~10 | ~12 | schema por operação e por feature; a interface 1:1 sumiu, mas entram o schema e os tipos de update |

O ganho está no que é transversal às telas. Uma mudança que atravessa o modelo inteiro não ficou menor.

### "Onde isso mora?"

| Dúvida | Como foi resolvida |
| --- | --- |
| Soma do saldo, usada por `wallets` e `cards` | dono em `domain/movements/infra`; ligada nas factories (`DIR-ARQ-024`) |
| Factories legadas precisando das leituras de carteira | importam `domain/wallets/infra/instances` |
| Textos de toast e confirmação usados por três features | `domain/wallets/ui/messages.ts`, por analogia com `DIR-FE-027` |
| Diálogo de confirmação "genérico" citado por `DEC-015`, que não existia | criado em `components/confirm-dialog/`, sem vocabulário de domínio |
| Cor do saldo pelo sinal, em quatro lugares | sinal em `core/`, cor em `domain/wallets/ui/themes/` |
| Schemas de id numérico e de data civil | `lib/schemas/` |
| "Não encontrado" × falha na leitura por id | `get*` devolve `success(null)`; a page decide o `notFound()` |

### Atrito, falta e sobra nas regras

1. **Escopo desatualizado.** `DIR-FE-010`, `011`, `012`, `015`, `016`, `017` e `023` têm `modules/*/ui/**` no campo Escopo: lidas ao pé da letra, não valem para o código novo, e deixam de valer para qualquer coisa quando `modules/` acabar.
2. **`DIR-ARQ-018` × consumidores legados.** A regra diz que só `features/*/factory.ts` importa `domain/*/infra`, mas durante a migração as factories legadas precisam de `instances.ts`. Falta a exceção escrita.
3. **Infra compartilhada entre entidades não tem casa.** A soma do razão serve a `wallets`, `cards` e `movements`, e `domain/a/infra` importando `domain/b/infra` é proibido. `cards` e `movements` vão bater nisso.
4. **Falta a convenção de "não encontrado".** `DIR-FE-002` manda dar `notFound()` só para recurso inexistente, mas nenhuma regra diz como o use case sinaliza isso.
5. **`DIR-FE-029` não prevê hooks idênticos.** Nos dois modais e nos arquivados não há delta; o config aponta as duas versões para o hook base. A regra, lida literalmente, pediria dois `hook.ts` que só repassam.
6. **`DIR-FE-005` pode sair de "pendente de verificação (Next 16)".** A verificação foi feita (seção acima) e conferida no build.
7. **Sobra:** pouca. As features só de confirmação custam 4 arquivos cada, mas nenhuma decisão ficou difícil por causa delas.

### Ajustes propostos (1 a 7 aplicados; o 3 com outra solução, ver `DEC-018`)

1. Trocar o Escopo das regras do item 1 para `features/**` e `domain/*/ui/**`, mantendo `modules/**` enquanto existir, e conferir se os globs de `check:rules` acompanham. **[aplicado]**
2. `DIR-ARQ-018` e `DIR-ARQ-023`: permitir `modules/*/infra/factories/**` → `domain/*/infra/instances` até o módulo consumidor migrar. **[aplicado]**
3. `DIR-ARQ-018`: decidir antes de `cycles`/`cards` o lugar da infra de razão compartilhada. Proposta: `lib/server/ledger/`, recebida pelos repositórios por injeção. **[aplicado via `DEC-018`/`DIR-ARQ-024`; `lib/server/ledger/` descartada]**
4. `DIR-APP-003` ou `DIR-FE-002`: leitura por id devolve `success(null)` quando não existe; `failure` fica para acesso negado e falha técnica. **[aplicado (`DIR-APP-003`, `DIR-FE-002`)]**
5. `DIR-FE-029`: quando não há diferença entre viewports, o `AdaptiveConfig` usa o hook base nas duas versões, sem `desktop/hook.ts` nem `mobile/hook.ts`. **[aplicado (`DEC-017`, `DIR-FE-029`)]**
6. `DIR-FE-005`: status para confirmada, citando a verificação; `DIR-FE-028`: citar `components/confirm-dialog` como primitiva. **[aplicado]**
7. `AGENTS.md`, "Referência de estrutura": apontar `domain/wallets` e as features de carteira como referência. **[aplicado]**
