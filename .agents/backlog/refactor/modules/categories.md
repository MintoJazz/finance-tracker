# Migração: `categories`

- **Status:** não iniciado
- **Ordem:** a definir (fase 0)
- **Depende de:** a definir pelo grafo de imports (fase 0)

## Destino previsto

- A mapear na etapa 1.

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

### DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- [ ] `listCategoryChildren` e `listArchivedCategories` sem `Page<T>`

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [ ] `from`/`to` como `Date`

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [ ] todos os 10 use cases

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [ ] `get-categories-tree`, `get-category-basic-info`, `get-category-children` e as 6 actions de `get-tab-content`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [ ] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [ ] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [ ] `@master/page.tsx`, `@modal/(.)create/page.tsx`; Server Components `category-detail/index.tsx` e `category-detail-tab-content/index.tsx` (via `category-tab.registry.ts`, 6 actions stub sem Factory — **exige criar o use case primeiro**)

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [ ] sem log em `@master/page.tsx`, `@modal/(.)create/page.tsx`, `category-detail/index.tsx`, `category-detail-tab-content/index.tsx`; `notFound()` genérico + falha silenciosa de pai em `[id]/edit/page.tsx`

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [ ] validação manual sem `safeParse` em `@master/page.tsx`, `[id]/edit/page.tsx`, `@modal/(.)create/page.tsx`, `categories/page.tsx`, `[id]/page.tsx` e `category-detail/index.tsx`

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [ ] `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [ ] _(a confirmar em `node_modules/next/dist/docs/` antes de tratar como legado)_ `categories/default.tsx`, `categories/@modal/{page,[...catchAll]/page}.tsx`, `(private)/@modal/{page,[...catchAll]/page}.tsx` _(item compartilhado com `(private)`)_

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [ ] `category-detail/index.tsx` (Server Component sem `AdaptiveConfig`); 6 views de aba (`category-{childrens,leaf-entries,leaf-indicators,overview-indicators,root-entries,root-indicators}/index.ts`) sem `types.ts`/`desktop/`/`mobile/`; `category-tab.registry.ts` solto na raiz de `views/`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [ ] validação manual de paginação/filtros sem `safeParse` em `categories/@master/page.tsx`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [ ] `create-category.action.ts` e `update-category.action.ts` (`try/catch` local + `err.message`); `get-categories-tree`, `get-category-basic-info`, `get-category-children` sem `safeParse`; `get-tab-content.action.ts` (6 stubs sem `safeParse`/Factory)

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [ ] `"layout"` nas 6 escritas (`create`, `update`, `archive-category`, `archive-subcategory`, `restore-category`, `restore-subcategory`)

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [ ] `create-category-modal/hook.ts` e `edit-category-modal/hook.ts` compartilham `CategoryFormSchema`; `.shape.*` em `category-wizard/steps/{basics,color,icon}.step.tsx`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [ ] omissão de `priority: "high"` em `archived-categories-list/hook.ts`; `catch` sem `console.error` ou vazando `error.message` em `categories/ui/components/category-icon-picker/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [ ] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `category-form/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [ ] `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [ ] hook morto `archive-category-modal/hook.ts`; `archived-categories-list/hook.ts` restaura sem confirmação; `router.refresh()` em `categories-master/{desktop,mobile}` (agora no `onSuccess` de `useConfirmAction`)

### DIR-FE-016 — Centralização de temas e rótulos de status

- [ ] `"Categoria arquivada"` inline em `archived-categories-list/index.tsx`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [ ] `date-fns` direto em `categories-master-filter/index.tsx`, `category-detail-header/index.tsx`, `use-categories-master-list.ts`, `category-detail/index.tsx`

### DIR-FE-018 — Detecção de viewport no servidor via getDeviceViewport + ViewContainer

- [ ] `category-detail-header/index.tsx` usa `useIsMobile()` no cliente para alternar renderização desktop/mobile

### DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- [ ] `archived/page.tsx` e `@modal/(.)archived/page.tsx` não carregam dados iniciais (`archived-categories-list/hook.ts` busca via `useEffect` no mount); `use-categories-master-list.ts` faz fetch no mount ao abrir subcategoria por URL direta

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [ ] árvore de categorias (`category-tree/category-tree.tsx`, `category-tree-item.tsx`) com `ListItem`. Árvore não é lista plana: avaliar se entra no padrão (linha com recuo) ou vira exceção registrada na regra.
