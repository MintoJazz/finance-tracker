# Migração: `cards`

- **Status:** não iniciado
- **Ordem:** a definir (fase 0)
- **Depende de:** a definir pelo grafo de imports (fase 0)

## Destino previsto

- A mapear na etapa 1.

## Saldo

- A soma do razão já está em `domain/movements/infra` (`balanceAmountQueries`, `DEC-018`). Na migração, o saldo segue a `DIR-ARQ-024`: `domain/cards/infra` declara `SumByBalance`, expõe `makeCardQueries(sumByBalance)` e a `factory.ts` da feature liga.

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

### DIR-ARQ-006 — Retorno explícito em use cases

- [ ] 6 de 7 use cases

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [ ] `get-cards.action`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [ ] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [ ] `@modal/(.)archived/page.tsx`, `@modal/(.)[id]/edit/page.tsx`, `[id]/@modal/(.)adjust-{deadlines,limit}/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [ ] sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx`; `notFound()` genérico sem log em `@modal/(.)[id]/edit/page.tsx` e `[id]/@modal/(.)adjust-{deadlines,limit}/page.tsx`

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [ ] `page.tsx` usa `.parse()` sem validar `page`/`pageSize`; `[id]/page.tsx` usa `Number()` + `ErrorView` e `from`/`to` sem Zod; 3 modais `[id]` usam `Number(id)` manual

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [ ] slot `@modal` duplicado em subrota (`cards/[id]/@modal/(.)edit`, `(.)adjust-deadlines`, `(.)adjust-limit`, `default.tsx`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`, `restore`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [ ] `default.tsx` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`); `[id]/layout.tsx` renderiza `{children}{modal}`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] `page.tsx` não valida `page`/`pageSize`; `[id]/page.tsx` fixa `page: 1, pageSize: 10`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `get-cards.action.ts` e `get-card-by-id.action.ts` sem `safeParse` e sem retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [ ] `"layout"` nas 6 escritas (`create`, `update`, `archive`, `restore`, `adjust-limit`, `adjust-deadlines`)

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [ ] `create-card-modal/hook.ts` e `edit-card-modal/hook.ts` compartilham `CardFormSchema`; `.shape.*` em `card-wizard/steps/{basics,limit,cycle}.step.tsx`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [ ] omissão de `priority: "high"` em `archived-cards-list/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [ ] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `card-form/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [ ] `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [ ] hooks mortos `archive-card-modal/hook.ts` e `restore-card-modal/hook.ts`; `archived-cards-list/index.tsx` restaura sem confirmação e chama `router.refresh()`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [ ] estado derivado inline (`percentage`/`isHighUsage`) em `card-limit-progress.tsx`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [ ] `adjust-card-*`, `card-profile/*` ← `agreements`

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [ ] listas de arquivados (`archived-*-list/index.tsx`) com `ListItem` e botão de restaurar na própria linha. Restaurar vai para a gaveta, com confirmação (`DEC-016`). _(item compartilhado com `cards`, `wallets`, `recurrences`)_

## Recebido de `cycles`

Movidos na migração de `cycles` (só o cartão usa); migram para `features/` com este módulo: `get-cycle-detail` (use case, spec e action), o make na `card.factory.ts` e `ui/views/cycle-statement/` (hooks e seção de lançamentos). O bloco visual está em `domain/cycles/ui/blocks/cycle-statement`.

- [ ] `DIR-FE-007`: paginação sem `safeParse` em `use-cycle-movements-paginated.ts`
- [ ] `DIR-FE-008`: validação manual em `get-cycle-detail.action.ts`
- [ ] `DIR-FE-019`: nova busca ao abrir com página ou filtros na URL (a página precisa validar e repassar)
- [ ] Seed da fatura: aberta na data atual, vencida, parcial, paga, vazia, mais de uma página, cartão arquivado, primeiro e último ciclo (datas relativas ao dia da carga)

## Recebido de `movements`

Movidos na migração de `movements` (só o cartão usa); migram para `features/` com este módulo: `get-card-statement` (use case, spec e interface `card-statement-queries`), `makeGetCardStatementUseCase` na `card.factory.ts`, `get-cycle-movement-entries.action` e o hook `use-movement-entry-filters`. A seção de lançamentos está em `domain/movements/ui/blocks/statement-section`.

- [ ] `DIR-FE-007`: filtros sem `safeParse` em `use-movement-entry-filters.ts`
- [ ] `DIR-FE-019`: o extrato do cartão busca de novo ao abrir com página ou filtros na URL
- [ ] `DIR-UX-011`: a lista mobile do cartão não abre a gaveta do item (passar `itemDrawer` ao `StatementSectionMobile`)
