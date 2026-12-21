# Migração: `categories`

- **Status:** concluído (tela desligada; o que outros módulos usam está em `domain/categories` e `features/icon-search`)
- **Ordem:** 6
- **Depende de:** `space` e `auth` (legados, até o fim)

## Escopo: a tela é desligada (`DEC-027`)

A tela de categorias (`/categories`: árvore, detalhe com abas, arquivadas, criar, editar, arquivar) vai ser substituída por outra. Esta migração **não migra a tela**: ela é apagada, e só o que outros módulos consomem vai para `domain/categories`. A tela nova nasce depois, como features sobre esse domínio.

Até lá, não há como editar, arquivar, restaurar ou ver o detalhe de categorias pelo app. Criar categoria e subcategoria continua possível dentro de recorrências, parcelamentos e do assistente de operações.

## O que fica (consumido por outros módulos)

Levantamento inicial de 19/12/2026, a completar na etapa 1.

| Peça | Consumidores conhecidos | Destino |
| --- | --- | --- |
| `models/category.schema.ts` (tipos, cores, `DEFAULT_CATEGORY_COLOR`, `SubcategoryOption`) | `operations`, `recurrences`, `installments` | `domain/categories/models` |
| `models/category-classification.schema.ts` e `application/services/category-classification.resolver.ts` (escolher ou criar categoria e subcategoria no caminho) | `installments`, `recurrences` | parte pura em `domain/categories/core`; criação em `domain/categories/infra`, utilizável dentro de uma transação aberta por outro (`bind*Repository(tx)`) |
| `application/policies/category.policy.ts` (`CategoryDomainError` e regras) | `operations` (erro), `installments`, `recurrences` | `domain/categories/core`, só o que é usado fora da tela |
| `CategoryPrismaQueries` e `ICategoryQueries` (opções de categoria e subcategoria) | `operations` (`category-options-prisma.provider.ts`), opções de formulário de `installments` e `recurrences` | `domain/categories/infra`, exposto em `instances.ts`; interface 1:1 removida |
| `CategoryPrismaRepository` (criar categoria e subcategoria) | resolução de classificação | `domain/categories/infra` |
| `CategoryColorPicker` e `CategoryIconPicker` | `operations` (`category-creation-steps`), `recurrences` (`category-appearance-fields.tsx`), `installments` (`change-installment-category-modal/mobile`) | `domain/categories/ui`, só props |
| Tradução da busca de ícones (`translate-icon-search.use-case.ts`, `translate-icon-search.action.ts`, `google-icon-translator.ts`, `icon-search-tokens.ts`) | `CategoryIconPicker` (chama a action direto) | ver "Decisões para o checkpoint", item 2 |
| Parte de `infra/mappers/category.mapper.ts` usada pelas consultas que ficam | — | `domain/categories/infra`, ou removida se for trivial (`DIR-ARQ-019`) |

## O que sai com a tela

A confirmar na etapa 1 que nada fora da tela usa cada item:

- `app/(private)/categories/**` (páginas, slots `@master` e `@modal`, `layout.tsx`, `loading.tsx`, `default.tsx`);
- views: `categories-master`, `category-detail`, as 6 views de aba e `category-tab.registry.ts`, `create-category-modal`, `edit-category-modal`, `archive-category-modal`;
- componentes: `archived-categories-list`, `categories-master-filter`, `categories-master-header`, `category-actions-drawer`, `category-detail-header`, `category-detail-skeleton`, `category-detail-tab-content`, `category-detail-tabs`, `category-tab-placeholder`, `category-tree`, `category-form`, `category-wizard`;
- actions e use cases só da tela: árvore, filhos, informações básicas, conteúdo das abas, arquivadas, criar, editar, arquivar e restaurar categoria e subcategoria;
- `ui/menu-actions/`, `models/category-tab.schema.ts`, `infra/mock/categories.mock.ts` (conferir a entrada `DIR-ARQ-012/mock-import` de `installments/.../change-category/page.tsx`);
- as rotas de categorias em `components/header/config.ts`, a entrada no menu de navegação e qualquer link para `/categories` em outras telas.

## Decisões para o checkpoint da etapa 1

1. **A rota `/categories`:** some (404) ou mostra uma página "em breve" até a tela nova.
2. **Busca de ícones:** o `CategoryIconPicker` chama uma action direto, e uma peça de `domain/*/ui` não pode importar actions. Proposta: a tradução vira uma feature de capacidade (`features/icon-search/`, com a action pública, `DIR-APP-006`, `DEC-015`), e o seletor recebe a função de busca por prop; cada consumidor passa a action.
3. **Seed:** casos usados só pela tela (indicadores e abas do detalhe) saem ou ficam para a tela nova.

## Ajustes na pipeline

- **Etapa 1:** inventário completo dos consumidores (`@/modules/categories` fora do módulo, em `app/`, `features/`, `domain/`, `modules/`, `components/` e `prisma/seed/`), mais os links para `/categories`. Cada arquivo do módulo é classificado como "fica" (com destino) ou "sai com a tela". O seed continua: outros módulos precisam de categorias.
- **Etapa 2:** rede de segurança só sobre o que fica: resolução de classificação (escolher e criar), consultas de opções e criação de categoria e subcategoria.
- **Etapas 3 a 5:** só o que fica. Não nasce nenhuma feature de tela de categorias.
- **Etapa 6:** só os seletores em `domain/categories/ui`. Os consumidores legados trocam o import; em `operations` é ajuste mecânico (`DEC-023`).
- **Etapa 7:** apagar `modules/categories` e `app/(private)/categories`, as entradas do cabeçalho, da navegação e os links. Os itens de "Dívida legada" que só existem em arquivos apagados fecham como "removido com a tela".
- **Etapa 8:** validar pelos consumidores, em desktop e mobile: criar recorrência com categoria nova (cor, ícone, busca de ícone); criar parcelamento com categoria nova; trocar a categoria de um parcelamento; no assistente de operação, criar categoria e subcategoria; a rota `/categories` conforme a decisão 1.

## Para a tela nova (registro)

- Volta a existir: criar, editar, arquivar e restaurar categoria e subcategoria, árvore, arquivadas e detalhe com indicadores.
- Base pronta depois desta migração: `domain/categories` (modelos, regras, consultas, escrita, seletores de cor e de ícone).
- Os itens de dívida legada da tela atual não precisam ser reproduzidos: a tela nova nasce com as regras novas (`DIR-FE-025` a `032`).

## Mapa de destino

Etapa 1, levantado em 19/12/2026. Completa e corrige o levantamento inicial acima.

### Árvore nova
```
domain/categories/
├── models/
│   ├── category.schema.ts                  # cores e ícone padrão, CategoryFormSchema, CategoryEntity, SubcategoryOption
│   └── category-classification.schema.ts
├── core/
│   ├── category-errors.ts                  # CategoryDomainError (estende DomainError) e subclasses usadas
│   ├── category-rules.ts (+spec)           # validar categoria, subcategoria e criação
│   ├── subcategory-option.ts (+spec)       # aparência herdada da categoria raiz
│   └── icon-search-tokens.ts (+spec)
├── infra/
│   ├── instances.ts                        # categoryQueries, categoryRepository, bindCategoryRepository, iconTranslator
│   ├── repositories/
│   │   ├── category-prisma.repository.ts (+integration spec)   # create, resolveSubcategoryId
│   │   └── category-prisma.queries.ts (+integration spec)      # opções de categoria e subcategoria
│   └── translation/google-icon-translator.ts
└── ui/blocks/
    ├── color-picker/index.tsx
    └── icon-picker/index.tsx               # recebe a busca por prop

features/icon-search/                       # capacidade (decisão 2)
├── factory.ts                              # cache em memória
├── use-cases/translate-icon-search.use-case.ts (+spec)
└── actions/translate-icon-search.action.ts # sessão por lib/server/session

prisma/seed/modules/category-fixtures.ts    # perfil test
```
Sem `infra/mappers/`: o que sobra do mapper é regra pura (vai para `core`) ou trivial (`DIR-ARQ-019`). Não nasce feature de tela.

Os seletores são **blocks**, não components: os dois guardam estado de interface (`DIR-FE-026`). Vão para o domain por serem usados por 2+ consumidores (`DIR-FE-027`).

### Arquivo por arquivo (`modules/categories/`)

#### Fica
| Origem | Destino | O que se perde |
| --- | --- | --- |
| `models/category.schema.ts` | `domain/categories/models` | schemas de update, archive, restore, árvore, `CategorySummary`/`Details`, `findCategoryInTree` |
| `models/category-classification.schema.ts` | `domain/categories/models` | — |
| `application/policies/category.policy.ts` | `core/category-errors.ts`, `core/category-rules.ts` | regras de update, archive, restore e `CategoryStateConflictError` |
| `application/services/category-classification.resolver.ts` | método do repositório (dúvida A) | — |
| `application/services/icon-search-tokens.ts` (+spec) | `domain/categories/core` | — |
| `application/use-cases/translate-icon-search.use-case.ts` (+spec) | `features/icon-search/use-cases` | — |
| `infra/repositories/category-prisma.repository.ts` | `domain/categories/infra` | update, archive, restore, `findParentCategory`; `create` devolve `{ id }` |
| `infra/repositories/category-prisma.queries.ts` | `domain/categories/infra` | árvore, filhos, por ID, arquivadas |
| `infra/mappers/category.mapper.ts` | `toSubcategoryOption` → `core`; `toCategoryOption` embutido na query | `toSummary`, `toArchivedGroups` |
| `infra/translation/google-icon-translator.ts` | `domain/categories/infra/translation` | — |
| `ui/actions/translate-icon-search.action.ts` | `features/icon-search/actions` | — |
| `ui/components/category-color-picker` | `domain/categories/ui/blocks/color-picker` | `resolveCategoryHexColor` (só a tela usava) |
| `ui/components/category-icon-picker` | `domain/categories/ui/blocks/icon-picker` | — |

#### Sai
| Arquivos | Motivo |
| --- | --- |
| `ui/views/**` | telas e modais desligados |
| `ui/components/**` (menos os 2 seletores) | só a tela usa |
| `ui/actions/**` (menos a tradução) | só a tela usa |
| `ui/menu-actions/**`, `models/category-tab.schema.ts` | só a tela usa |
| os 10 use cases de árvore, filhos, info básica, arquivadas, criar, editar, arquivar e restaurar | só a tela usa; recorrências e parcelamentos criam pelo repositório, não por `CreateCategoryUseCase` |
| `infra/factories/category.factory.ts` | sem use case para montar |
| `application/interfaces/*` | interfaces 1:1; o consumidor declara o tipo que usa |
| `infra/repositories/category-prisma.queries.spec.ts` | testa leitura por ID, que sai |
| `infra/mock/categories.mock.ts` | ver dúvida C |
| `app/(private)/categories/**` | rota desligada |

### Consumidores a ajustar
| Quem | Usa hoje | Ajuste |
| --- | --- | --- |
| `recurrences`: use cases `create`/`update`, UoW e interface | resolver, erro, repositório | `categoryRepo.resolveSubcategoryId`; `bindCategoryRepository` injetado pela factory |
| `recurrences`: factory, `get-recurrence-form-options` | queries | `categoryQueries` de `instances.ts`; tipo local |
| `recurrences`: `recurrence.mapper.ts` | `CategoryMapper` | função de `core` |
| `recurrences`: schemas, `recurrence-classification.utils` | models | troca de import |
| `recurrences`: `new-entity.steps`, `category-appearance-fields` | seletores | novo import e prop de busca |
| `installments`: `create`, `change-category`, UoW e interface | resolver, erro, repositório | igual a `recurrences` |
| `installments`: factory, `get-installment-form-options`, `installment.mapper` | queries, mapper | igual a `recurrences` |
| `installments`: schemas | models | troca de import |
| `operations`: provider e factory | queries | factory passa `categoryQueries` (mecânico) |
| `operations`: handler, `execute-operation` | policy, erro | import de `core` (mecânico) |
| `operations`: `color-field`, `icon-field`, `desktop-form` | seletores | novo import e prop de busca (mecânico) |
| `operations`: schemas, summary, mocks | `SubcategoryOption` | troca de import |
| specs dos três módulos | tipos e fakes de repositório | só o `setup()` |

`installments` **não** usa os seletores, ao contrário do que diz o levantamento inicial.

### Links para `/categories`
| Onde | Ajuste |
| --- | --- |
| `components/header/config.ts` (4 entradas), `components/sidebar/config.ts` | remover |
| `lib/routes.ts` (`categoryHref`) | remover |
| `domain/movements/ui/themes/account-link.ts` | `CATEGORY: null` (vínculo do extrato vira texto) |
| gavetas de recorrência e de parcelamento | categoria sai de "Vínculos" e vai para os detalhes como texto (`DIR-UX-013`); atualizar o mapa linha × painel |
| 13 `revalidatePath("/categories")` em `recurrences`, `installments`, `operations` | remover |
| `.agents/rules/frontend/components.md` (`DIR-FE-024`) | tirar `categoryHref` do exemplo e da lista |

As três linhas do meio **não estavam** no levantamento inicial e mudam o que o usuário vê.

### Três decisões para o checkpoint

Confirmadas em 21/12/2026, como recomendado.

1. **Rota `/categories`.** Recomendo **404**: todos os links somem, e uma página "em breve" seria código a apagar depois.
2. **Busca de ícones.** Recomendo a **proposta do módulo**: `features/icon-search/` com action pública, e o seletor recebe `searchTokens(query)` por prop. Já refletida na árvore.
3. **Seed.** Recomendo **não remover nada**: não há módulo de seed só da tela. A árvore de `ana-categories` é usada por todos, e a subcategoria arquivada dela cobre o filtro das opções. Só se acrescenta `category-fixtures` (perfil `test`).

### Dúvidas que o mapa levanta

Confirmadas em 21/12/2026: A, B e D como propostas. C mudou depois da explicação: ver o item.

- **A. Onde fica a resolução de classificação.** Ela é `async`, então não cabe em `core` (`DIR-CORE-003`), e o legado não pode importar `infra`. Proposta: método `resolveSubcategoryId` no repositório, usando as regras puras de `core`. Custo: os fakes dos specs legados mudam, e o spec do resolver vira integração.
- **B. Apagar a tela primeiro.** Proposta: apagar rotas, views, actions, use cases e links logo depois da rede de segurança, antes da etapa 3, para não adaptar cerca de 60 arquivos que vão sumir. Difere da ordem da pipeline (etapa 7).
- **C. Mock de categorias.** O fallback para mock nas páginas de formulário é dívida de `DIR-ARQ-012`/`DIR-FE-002` de `recurrences` e `installments`. Nas quatro páginas, a falha de leitura passa a mostrar `ErrorView` com log, e `categories.mock.ts` sai sem cópia.
- **D. `components/master-detail`** só é usado por categorias. Proposta: apagar junto. `components/list-item` continua (usado por `recurrences`).

### Casos de seed, dados de outro domínio e `operations`
- **`category-fixtures` (perfil `test`):** raiz ativa e arquivada; subcategoria ativa, arquivada e sob raiz arquivada; com aparência própria e herdada; categoria de outro contexto.
- **Dados de outro domínio:** nenhum (o `amount` da árvore sai com a tela).
- **Escrita em transação de outro:** `bindCategoryRepository(tx)`.
- **Item novo em `operations/inbox.md`:** `CreateCategoryBalanceHandler` duplica a criação do repositório; unificar no redesenho.

### Dívida legada
| Item | Etapa |
| --- | --- |
| `ARQ-001`, `002`, `005`, `007`, `014`; `FE-001` a `004`, `006` a `010`, `012`, `014` a `019`, `023` | removido com a tela |
| `FE-005` | a parte de `categories` sai; a de `(private)` segue |
| `ARQ-008` (specs) | 2 a 4 |
| `FE-011` (`catch` sem log no seletor de ícones) | 6 |

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Árvore final de UI

```
domain/categories/ui/blocks/
├── color-picker/index.tsx
└── icon-picker/index.tsx      # recebe `searchTokens(query)` por prop
features/icon-search/          # sem UI: factory, use case e action
```

Não nasceu feature de tela.

### Validação (etapa 8)

`typecheck`, `check:rules`, `npm test`, `test:integration`, `build`, `db:seed:reset`, `check:seed` e `check:db` passam. `lint` já falhava antes da migração (101 erros e 36 avisos em `cb599b7`) e termina com 98 erros e 36 avisos, sem item novo.

Telas conferidas com Chrome headless sobre o build, com o usuário do seed: `/categories` em 404 e sem links (desktop e mobile); criar recorrência e parcelamento com categoria e subcategoria novas, cor e busca de ícone, e trocar a categoria de um parcelamento (desktop); criar categoria e subcategoria no assistente de operação e confirmar a operação (desktop); gaveta da recorrência, gaveta do extrato e seletores em carrossel na criação de recorrência (mobile).

## Dívida legada a fechar

Com a tela desligada (`DEC-027`), os itens que só existem em arquivos apagados fecham como "removido com a tela". Seguem valendo os que atingem o que fica (use cases e consultas mantidos, `CategoryIconPicker`, `category.policy.ts`).

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- [x] `listCategoryChildren` e `listArchivedCategories` sem `Page<T>` _(removido com a tela)_

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [x] `from`/`to` como `Date` _(removido com a tela)_

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [x] todos os 10 use cases _(removido com a tela)_

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [x] `get-categories-tree`, `get-category-basic-info`, `get-category-children` e as 6 actions de `get-tab-content` _(removido com a tela)_

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica) _(fechado nas etapas 2 a 4: specs em `domain/categories` e `features/icon-search`)_

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [x] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_ _(removido com a tela)_

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [x] `@master/page.tsx`, `@modal/(.)create/page.tsx`; Server Components `category-detail/index.tsx` e `category-detail-tab-content/index.tsx` (via `category-tab.registry.ts`, 6 actions stub sem Factory — **exige criar o use case primeiro**) _(removido com a tela)_

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [x] sem log em `@master/page.tsx`, `@modal/(.)create/page.tsx`, `category-detail/index.tsx`, `category-detail-tab-content/index.tsx`; `notFound()` genérico + falha silenciosa de pai em `[id]/edit/page.tsx` _(removido com a tela)_

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] validação manual sem `safeParse` em `@master/page.tsx`, `[id]/edit/page.tsx`, `@modal/(.)create/page.tsx`, `categories/page.tsx`, `[id]/page.tsx` e `category-detail/index.tsx` _(removido com a tela)_

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [x] `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`) _(removido com a tela)_

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [x] _(a confirmar em `node_modules/next/dist/docs/` antes de tratar como legado)_ `categories/default.tsx`, `categories/@modal/{page,[...catchAll]/page}.tsx`, `(private)/@modal/{page,[...catchAll]/page}.tsx` _(item compartilhado com `(private)`)_ _(a parte de `categories` saiu com a tela; a de `(private)` segue com o `(private)`)_

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [x] `category-detail/index.tsx` (Server Component sem `AdaptiveConfig`); 6 views de aba (`category-{childrens,leaf-entries,leaf-indicators,overview-indicators,root-entries,root-indicators}/index.ts`) sem `types.ts`/`desktop/`/`mobile/`; `category-tab.registry.ts` solto na raiz de `views/` _(removido com a tela)_

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [x] validação manual de paginação/filtros sem `safeParse` em `categories/@master/page.tsx` _(removido com a tela)_

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `create-category.action.ts` e `update-category.action.ts` (`try/catch` local + `err.message`); `get-categories-tree`, `get-category-basic-info`, `get-category-children` sem `safeParse`; `get-tab-content.action.ts` (6 stubs sem `safeParse`/Factory) _(removido com a tela)_

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `"layout"` nas 6 escritas (`create`, `update`, `archive-category`, `archive-subcategory`, `restore-category`, `restore-subcategory`) _(removido com a tela, incluindo os `revalidatePath("/categories")` dos outros módulos)_

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [x] `create-category-modal/hook.ts` e `edit-category-modal/hook.ts` compartilham `CategoryFormSchema`; `.shape.*` em `category-wizard/steps/{basics,color,icon}.step.tsx` _(removido com a tela)_

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] omissão de `priority: "high"` em `archived-categories-list/hook.ts`; `catch` sem `console.error` ou vazando `error.message` em `categories/ui/components/category-icon-picker/index.tsx` _(o toast saiu com a tela; o `catch` sem log do seletor foi corrigido na etapa 6)_

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [x] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `category-form/index.tsx` _(removido com a tela)_

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [x] `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`) _(removido com a tela)_

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [x] hook morto `archive-category-modal/hook.ts`; `archived-categories-list/hook.ts` restaura sem confirmação; `router.refresh()` em `categories-master/{desktop,mobile}` (agora no `onSuccess` de `useConfirmAction`) _(removido com a tela)_

### DIR-FE-016 — Centralização de temas e rótulos de status

- [x] `"Categoria arquivada"` inline em `archived-categories-list/index.tsx` _(removido com a tela)_

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [x] `date-fns` direto em `categories-master-filter/index.tsx`, `category-detail-header/index.tsx`, `use-categories-master-list.ts`, `category-detail/index.tsx` _(removido com a tela)_

### DIR-FE-018 — Detecção de viewport no servidor via getDeviceViewport + ViewContainer

- [x] `category-detail-header/index.tsx` usa `useIsMobile()` no cliente para alternar renderização desktop/mobile _(removido com a tela)_

### DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- [x] `archived/page.tsx` e `@modal/(.)archived/page.tsx` não carregam dados iniciais (`archived-categories-list/hook.ts` busca via `useEffect` no mount); `use-categories-master-list.ts` faz fetch no mount ao abrir subcategoria por URL direta _(removido com a tela)_

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [x] árvore de categorias (`category-tree/category-tree.tsx`, `category-tree-item.tsx`) com `ListItem`. Árvore não é lista plana: avaliar se entra no padrão (linha com recuo) ou vira exceção registrada na regra. _(removido com a tela)_
