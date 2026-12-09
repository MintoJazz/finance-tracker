# Legado de Frontend (`DIR-FE-*`)

Inventário das violações legadas às regras de `.agents/rules/frontend.md`, agrupadas por regra e por módulo.

## DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- `wallets`: `@modal/(.)archived/page.tsx`, `@modal/(.)[id]/edit/page.tsx`
- `recurrences`: `[id]/page.tsx`, `@modal/(.)archived/page.tsx`, `@modal/(.)create/page.tsx`, `@modal/(...)recurrences/[id]/{adjust-amount,adjust-deadlines,edit}/page.tsx`
- `cards`: `@modal/(.)archived/page.tsx`, `@modal/(.)[id]/edit/page.tsx`, `[id]/@modal/(.)adjust-{deadlines,limit}/page.tsx`
- `categories`: `@master/page.tsx`, `@modal/(.)create/page.tsx`; Server Components `category-detail/index.tsx` e `category-detail-tab-content/index.tsx` (via `category-tab.registry.ts`, 6 actions stub sem Factory — **exige criar o use case primeiro**)
- `installments`: `@modal/(.)create/page.tsx`, `@modal/(...)installments/[id]/{adjust-deadlines,adjust-values,change-card,change-category,edit}/page.tsx`
- `operations`: `@modal/(.)operations/new/page.tsx` (reusada por `operations/new/page.tsx`)
- `(private)`: `app/(private)/layout.tsx` (`getUserContextAction` — **exige criar o use case primeiro**)

## DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- `wallets`: sem checagem de sessão em `@modal/(.)create/page.tsx`; sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx` (perfil e movimentos); `notFound()` genérico sem log em `@modal/(.)[id]/edit/page.tsx`
- `recurrences`: sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx` (perfil e ciclos); `notFound()` genérico sem log em `@modal/(...)recurrences/[id]/{adjust-amount,adjust-deadlines,edit}/page.tsx`; fallback para mock em `@modal/(.)create/page.tsx` e `edit/page.tsx` (`DIR-ARQ-012`)
- `cards`: sem checagem de sessão em `@modal/(.)create/page.tsx`; sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx`; `notFound()` genérico sem log em `@modal/(.)[id]/edit/page.tsx` e `[id]/@modal/(.)adjust-{deadlines,limit}/page.tsx`
- `categories`: sem log em `@master/page.tsx`, `@modal/(.)create/page.tsx`, `category-detail/index.tsx`, `category-detail-tab-content/index.tsx`; `notFound()` genérico + falha silenciosa de pai em `[id]/edit/page.tsx`
- `installments`: fallback para mock em `@modal/(.)create/page.tsx` e `change-category/page.tsx` (`DIR-ARQ-012`); `notFound()` genérico sem log nos 5 modais `[id]` (`adjust-deadlines`, `adjust-values`, `change-card`, `change-category`, `edit`)
- `operations`: fallback silencioso para `MOCK_OPERATION_OPTIONS` em `@modal/(.)operations/new/page.tsx` (`DIR-ARQ-012`)
- `playground`: sem checagem de sessão em `playground/statement/page.tsx`

## DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- `wallets`: `page.tsx` usa `.parse()` só em `search` e não valida `page`/`pageSize`; `[id]/page.tsx` valida manualmente (`Number`/`Math.floor`) e usa `ErrorView` para `id` inválido; `@modal/(.)[id]/edit/page.tsx` usa `Number(id)` manual
- `recurrences`: `[id]/page.tsx` usa `Number()` + `ErrorView` e mistura `safeParse` com `parseInt`/`trim`; 3 modais `[id]` (`adjust-amount`, `adjust-deadlines`, `edit`) usam `Number(id)` manual
- `cards`: `page.tsx` usa `.parse()` sem validar `page`/`pageSize`; `[id]/page.tsx` usa `Number()` + `ErrorView` e `from`/`to` sem Zod; 3 modais `[id]` usam `Number(id)` manual
- `categories`: validação manual sem `safeParse` em `@master/page.tsx`, `[id]/edit/page.tsx`, `@modal/(.)create/page.tsx`, `categories/page.tsx`, `[id]/page.tsx` e `category-detail/index.tsx`
- `installments`: `Number(id)`/`Number.isInteger` nos 5 modais `[id]`
- `operations`: `@modal/(.)operations/new/page.tsx` usa `operation-seed.schema.ts` com conversões manuais misturadas
- `auth`: `callbackUrl` sem `safeParse` em `login/page.tsx` e `signup/page.tsx`

## DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- `wallets`: slot `@modal` duplicado em subrota (`wallets/[id]/@modal/(.)edit/page.tsx`, `wallets/[id]/@modal/default.tsx`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`, `restore`)
- `cards`: slot `@modal` duplicado em subrota (`cards/[id]/@modal/(.)edit`, `(.)adjust-deadlines`, `(.)adjust-limit`, `default.tsx`); import de helper de modal de `agreements` (`card-profile/{desktop,mobile}/hook.ts`, `adjust-card-{limit,deadlines}-modal/hook.ts`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`, `restore`)
- `recurrences`: import de helper de modal de `agreements` (`recurrences-overview/shared.ts`, `recurrence-profile/{desktop,mobile}/hook.ts`, `adjust-recurrence-{amount,deadlines}-modal/hook.ts`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`)
- `installments`: import de helper de modal de `agreements` (`installments-overview/shared.ts`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `adjust-values`, `adjust-deadlines`, `change-card`, `change-category`)
- `agreements`: `setTimeout(..., 300)` fora de helper global (`use-adjust-modal.ts`)
- `categories`: `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`)
- `operations`: `setTimeout(..., 300)` fora de helper global (`operation-wizard-modal/hook.ts`)
- `components` (global): `router.back()` seco sem animação em `components/archived/archived-sheet.tsx`

## DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- `wallets`: `default.tsx` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`); `[id]/layout.tsx` renderiza `{children}{modal}`
- `cards`: `default.tsx` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`); `[id]/layout.tsx` renderiza `{children}{modal}`
- `recurrences`: `[id]/layout.tsx` pass-through (`return <>{children}</>`)
- `operations`: `operations/default.tsx` retornando `null` sem slot paralelo próprio
- `categories` / `(private)` _(a confirmar em `node_modules/next/dist/docs/` antes de tratar como legado)_: `categories/default.tsx`, `categories/@modal/{page,[...catchAll]/page}.tsx`, `(private)/@modal/{page,[...catchAll]/page}.tsx`

## DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- `recurrences`: `archive-recurrence-modal/index.ts` e `restore-recurrence-modal/index.ts` sem hook/AdaptiveConfig; `recurrences-overview/shared.ts`
- `installments`: `archive-installment-modal/index.ts` sem hook/AdaptiveConfig; `installments-overview/shared.ts`
- `auth`: `login/index.tsx` e `signup/index.tsx` sem `AdaptiveConfig`/`desktop/`/`mobile/`
- `categories`: `category-detail/index.tsx` (Server Component sem `AdaptiveConfig`); 6 views de aba (`category-{childrens,leaf-entries,leaf-indicators,overview-indicators,root-entries,root-indicators}/index.ts`) sem `types.ts`/`desktop/`/`mobile/`; `category-tab.registry.ts` solto na raiz de `views/`

## DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- `wallets`: `page.tsx` não valida `page`/`pageSize`; `[id]/page.tsx` valida paginação/filtros manualmente sem `safeParse`
- `recurrences`: `recurrences-overview/shared.ts` filtra no cliente com `filterRecurrences` do mock (`DIR-ARQ-012`); `desktop/hook.ts` e `mobile/hook.ts` fazem `.slice()` local
- `cards`: `page.tsx` não valida `page`/`pageSize`; `[id]/page.tsx` fixa `page: 1, pageSize: 10`
- `installments`: `page.tsx` ignora `searchParams`; `installments-overview/shared.ts` filtra com `filterInstallments` do mock (`DIR-ARQ-012`); `desktop/hook.ts` e `mobile/hook.ts` fazem `.slice()` local
- `categories`: validação manual de paginação/filtros sem `safeParse` em `categories/@master/page.tsx`
- `cycles`: validação manual de paginação/filtros sem `safeParse` em `use-cycle-movements-paginated.ts`
- `movements`: validação manual de paginação/filtros sem `safeParse` em `use-movement-entries-data.ts`, `use-wallet-movements-data.ts`, `use-movement-entry-filters.ts`, `use-wallet-movement-filters.ts`

## DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- `wallets`: `get-wallets.action.ts` e `get-wallet-by-id.action.ts` sem `safeParse` e sem retorno explícito
- `recurrences`: `get-recurrences.action.ts` sem `safeParse` e sem retorno explícito; `get-recurrence-form-options.action.ts` sem retorno explícito; `get-recurrence-profile.action.ts` e `get-recurrence-cycles.action.ts` com `try/catch` devolvendo `error.message` (e `.parse()` em `cycles`)
- `auth`: `get-user-context.action.ts` chama `SpaceFactory` sem contrato transversal; `login`, `signup`, `logout`, `update-avatar` sem `safeParse` e/ou retorno explícito
- `cards`: `get-cards.action.ts` e `get-card-by-id.action.ts` sem `safeParse` e sem retorno explícito
- `categories`: `create-category.action.ts` e `update-category.action.ts` (`try/catch` local + `err.message`); `get-categories-tree`, `get-category-basic-info`, `get-category-children` sem `safeParse`; `get-tab-content.action.ts` (6 stubs sem `safeParse`/Factory); `translate-icon-search.action.ts` (sem `getSession`, `safeParse`, Factory, com `try/catch`)
- `cycles`: `get-card-invoice-options.action.ts` e `get-cycle-detail.action.ts` com validação manual
- `installments`: `adjust-installment-deadlines` e `archive-installment` mockadas sem Factory + `id` manual; `adjust-installment-values`, `change-installment-card`, `change-installment-category`, `update-installment-name`, `get-installment-by-id` com `id` sem `safeParse`; `get-installment-form-options.action.ts` sem retorno explícito
- `operations`: `execute-operation.action.ts` sem `safeParse` + `try/catch` devolvendo `err.message`
- `space`: `switch-context.action.ts` sem `safeParse`
- `storage`: `confirm-upload.action.ts` e `request-upload.action.ts` sem `safeParse`

## DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- `wallets`: `"layout"` nas 4 escritas (`create`, `update`, `archive`, `restore`)
- `recurrences`: `"layout"` nas 7 escritas (`create`, `update`, `archive`, `restore`, `set-active`, `adjust-amount`, `adjust-deadlines`)
- `cards`: `"layout"` nas 6 escritas (`create`, `update`, `archive`, `restore`, `adjust-limit`, `adjust-deadlines`)
- `categories`: `"layout"` nas 6 escritas (`create`, `update`, `archive-category`, `archive-subcategory`, `restore-category`, `restore-subcategory`)
- `installments`: `"layout"` em 5 escritas + revalidação cross-module (`/cards`, `/categories`) sem comentário em `adjust-installment-values`, `change-installment-card`, `change-installment-category`, `update-installment-name` (`create` tem comentários, mas usa `"layout"`)
- `operations`: `execute-operation.action.ts` revalida 6 módulos com `"layout"` sem comentário
- `auth`: `update-avatar.action.ts` sem `revalidatePath`
- `space`: `switch-context.action.ts` sem `revalidatePath`

## DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- `wallets`: `edit-wallet-modal/hook.ts` reutiliza `CreateWalletSchema`; `wallet-wizard/steps/basics.step.tsx` acessa `CreateWalletSchema.shape.name`
- `cards`: `create-card-modal/hook.ts` e `edit-card-modal/hook.ts` compartilham `CardFormSchema`; `.shape.*` em `card-wizard/steps/{basics,limit,cycle}.step.tsx`
- `categories`: `create-category-modal/hook.ts` e `edit-category-modal/hook.ts` compartilham `CategoryFormSchema`; `.shape.*` em `category-wizard/steps/{basics,color,icon}.step.tsx`
- `operations`: `.shape.*` em `operation-wizard/steps/intents/category-creation-steps/index.tsx` e `base/{custody-step,amount-step,details-step/desktop.step,details-step/mobile.steps}`

## DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- `hooks` (global): `hooks/use-archive-restore.ts` (contrato `Promise<void>` que obriga chamadores a dar `throw new Error(result.error)`)
- `wallets`: chamadores de `use-archive-restore.ts` (`wallets-overview/{desktop,mobile}`, `wallet-profile/{desktop,mobile}`); omissão de `priority: "high"` em `archived-wallets-list/index.tsx`
- `recurrences`: chamadores de `use-archive-restore.ts` (`recurrences-overview/shared.ts`, `recurrence-profile/{desktop,mobile}`); omissão de `priority: "high"` em `archived-recurrences-list/index.tsx`
- `cards`: chamadores de `use-archive-restore.ts` (`cards-overview/{desktop,mobile}`, `card-profile/{desktop,mobile}`); omissão de `priority: "high"` em `archived-cards-list/index.tsx`
- `categories`: chamadores de `use-archive-restore.ts` (`category-detail-header/index.tsx`, `categories-master/{desktop,mobile}`); omissão de `priority: "high"` em `archived-categories-list/hook.ts`; `catch` sem `console.error` ou vazando `error.message` em `categories/ui/components/category-icon-picker/index.tsx`
- `agreements`: action no cliente sem `catch`/toast genérico em `agreements/ui/hooks/use-adjust-modal.ts`
- `auth`: actions no cliente sem `catch`/toast genérico em `auth/ui/views/{login,signup}/hook.ts`
- `operations`: action no cliente sem `catch`/toast genérico em `operations/ui/views/operation-wizard-modal/hook.ts`
- `installments`: actions no cliente sem `catch`/toast genérico em `installments/ui/views/{adjust-deadlines,adjust-values,change-card,change-category,edit}-modal/hook.ts` e `installments-overview/shared.ts`
- `storage`: `catch` sem `console.error` ou vazando `error.message` em `storage/ui/hooks/use-upload.ts`

## DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- `components` (global): submit sem `isSubmitting`/`Loader2` em `components/form/form-component/index.tsx` (afeta `modules/auth/ui/components/login-form/index.tsx`)
- `recurrences`: sem Skeleton dedicado em `recurrence-profile/{desktop,mobile}/index.tsx`; `recurrence-cycle-table/index.tsx` ignora `isLoading` e renderiza empty state; `recurrence-cycle-list/index.tsx` sem `isLoading`/Skeleton
- `wallets`: `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `wallet-form/index.tsx`
- `cards`: `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `card-form/index.tsx`
- `categories`: `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `category-form/index.tsx`
- `installments`: `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `installment-action-modal-shell.tsx`

## DIR-FE-013 — Globais agnósticos de domínio (sem @/modules nem vocabulário de entidade)

- `components` (global): imports de `@/modules/**` em `components/global-actions/default-actions.tsx`, `components/sidebar/user-menu.tsx`, `components/sidebar/index.tsx` (`operations`, `auth`, `space`); vocabulário de domínio em `components/wizard/layouts/wizard-dialog.tsx` (`"Nova Operação"`)
- `hooks` (global): vocabulário de domínio em `hooks/use-archive-restore.ts` (`walletName`, `entityName = "Carteira"`)

## DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- `wallets`: `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)
- `recurrences`: `actionsMenuContext` montado em `recurrences-overview/shared.ts` (`DIR-FE-006`)
- `installments`: `actionsMenuContext` montado em `installments-overview/shared.ts` (`DIR-FE-006`)
- `cards`: `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)
- `categories`: `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)

## DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- `hooks` (global): `hooks/use-archive-restore.ts` abre via `?archive=`/`?restore=`
- `wallets`: `?archive=`/`?restore=` em `wallets-overview/{desktop,mobile}` e `wallet-profile/{desktop,mobile}`; hooks mortos `archive-wallet-modal/hook.ts` e `restore-wallet-modal/hook.ts`; `archived-wallets-list/index.tsx` restaura sem confirmação e chama `router.refresh()`
- `recurrences`: `?archive=`/`?restore=` em `recurrences-overview/shared.ts` e `recurrence-profile/{desktop,mobile}`; `router.refresh()` após `restoreRecurrenceAction` em `recurrence-profile/{desktop,mobile}`; `archived-recurrences-list/index.tsx` restaura sem confirmação e chama `router.refresh()`
- `cards`: `?archive=`/`?restore=` em `cards-overview/{desktop,mobile}` e `card-profile/{desktop,mobile}`; hooks mortos `archive-card-modal/hook.ts` e `restore-card-modal/hook.ts`; `archived-cards-list/index.tsx` restaura sem confirmação e chama `router.refresh()`
- `categories`: `?archive=` em `categories-master/{desktop,mobile}` e `category-detail-header/index.tsx`; hook morto `archive-category-modal/hook.ts`; `archived-categories-list/hook.ts` restaura sem confirmação; `router.refresh()` em `categories-master/{desktop,mobile}`
- `installments`: `?archive=` manual em `installments-overview/shared.ts`
- `operations`: `router.refresh()` em `operation-wizard-modal/hook.ts`

## DIR-FE-016 — Centralização de temas e rótulos de status

- `wallets`: `"Arquivada"` inline divergente entre lista/tabela (`wallet-list/list-item.tsx`, `wallet-table/columns.tsx`, `wallet-actions-drawer/header.tsx`) e perfil (`wallet-profile/{desktop,mobile}`)
- `recurrences`: cores inline em ciclos (`recurrence-cycle-list/list-item.tsx`, `recurrence-cycle-table/columns.tsx`) e ícones de status fora do tema (`recurrence-cycle-list/list-item.tsx`)
- `cards`: `"Arquivado"` inline divergente entre lista/tabela (`card-list/list-item.tsx`, `card-table/columns.tsx`, `card-actions-drawer/header.tsx`) e perfil (`card-profile/{desktop,mobile}`)
- `categories`: `"Categoria arquivada"` inline em `archived-categories-list/index.tsx`
- `cycles`: 9 status de domínio fora de `ui/themes/` (estão em `cycle-summary/labels.ts`)
- `installments`: cores inline em `installment-progress.tsx`
- `movements`: cores inline em `movement-amount-span.tsx`, `presentation.ts`, `movement-entry-avatar.tsx`

## DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- `wallets`: estado derivado inline (`isNegative`) em `wallet-list/list-item.tsx`, `wallet-actions-drawer/header.tsx`, `wallet-table/columns.tsx`, `wallet-profile/{desktop,mobile}`
- `recurrences`: `date-fns` direto em `day-month-picker.tsx`, `date-range-{popover,drawer}.tsx`, `recurrence-form.utils.ts`, `use-recurrence-cycle-filters.ts`
- `categories`: `date-fns` direto em `categories-master-filter/index.tsx`, `category-detail-header/index.tsx`, `use-categories-master-list.ts`, `category-detail/index.tsx`
- `installments`: `date-fns` direto em `installment-values-form/preview-card.tsx`, `adjust-installment-values-modal/mobile/index.tsx`, `installment-form.utils.ts`
- `movements`: `date-fns` direto em `movement-filter/index.tsx`
- `cards`: estado derivado inline (`percentage`/`isHighUsage`) em `card-limit-progress.tsx`

## DIR-FE-018 — Detecção de viewport no servidor via getDeviceViewport + ViewContainer

- `categories`: `category-detail-header/index.tsx` usa `useIsMobile()` no cliente para alternar renderização desktop/mobile

## DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- `categories`: `archived/page.tsx` e `@modal/(.)archived/page.tsx` não carregam dados iniciais (`archived-categories-list/hook.ts` busca via `useEffect` no mount); `use-categories-master-list.ts` faz fetch no mount ao abrir subcategoria por URL direta
- `movements` / `cycles`: refetch no mount quando há `page > 1` ou filtros na URL em `use-wallet-movements-data.ts`, `use-cycle-movements-paginated.ts`, `use-movement-entries-data.ts`
- `operations`: `card-invoice-picker.tsx` busca faturas via `useEffect` no mount quando o wizard abre com cartão pré-selecionado

## DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- `wallets`: `wallet-profile/*` ← `movements`
- `recurrences`: `adjust-recurrence-*`, `recurrence-profile/*`, `recurrences-overview/shared.ts` ← `agreements`, `movements`, `categories`, `cycles`, etc.
- `cards`: `adjust-card-*`, `card-profile/*` ← `agreements`, `cycles`, `movements`
- `categories`: 5 arquivos ← `movements/.../category-badge*`
- `cycles`: `cycle-statement/*`, `cycle-summary/labels.ts`, `get-cycle-detail.action.ts` ← `movements`
- `installments`: ← `movements`, `operations`, `recurrences`, `agreements`
- `movements`: `get-cycle-movement-entries.action.ts` ← `cycles`
- `operations`: ← `movements`, `cycles`, `categories`
- `auth`: `signup-avatar-step.tsx` ← `storage`; `get-user-context.action.ts` ← `space`
