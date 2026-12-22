# Migração: `recurrences`

- **Status:** concluído (telas conferidas à mão em 22/12/2026)
- **Ordem:** 7
- **Depende de:** `agreements` e `categories`; `space` e `auth` (legados, até o fim); UI: `entity-picker` de `operations`

## Mapa de destino

### Árvore atual (155 arquivos, ~12,3k linhas)

```
modules/recurrences/
├── application/
│   ├── interfaces/          4 (repository, queries, cycle-list-queries, uow)
│   ├── policies/            recurrence.policy.ts
│   ├── services/            recurrence-schedule.calculator(+spec)
│   └── use-cases/           11 use cases + 7 specs
├── infra/
│   ├── factories/           recurrence.factory.ts
│   ├── mappers/             recurrence, recurrence-write, recurrence-cycle-item (+2 specs)
│   ├── mock/                recurrences.mock, recurrence-cycles.mock
│   ├── repositories/        repository, queries(+spec), cycle-list queries
│   └── uow/                 recurrence-prisma.uow.ts
├── models/schemas/          item, details, form(+spec), edit, adjustment, status, cycle-filters, form-options
└── ui/
    ├── actions/             11
    ├── components/
    │   ├── recurrence-{table,list,filter,cycle-filter,form,wizard}/
    │   ├── recurrence-{profile-card,actions-drawer}/, archived-recurrences-list/
    │   └── recurrence-avatar, recurrence-status-badge
    ├── hooks/               filters, cycle-filters, status-actions, classification-patch
    ├── menu-actions/, themes/, utils/
    └── views/               overview, profile, create, edit, adjust-amount, adjust-deadlines, archive, restore

app/(private)/recurrences/
├── layout.tsx, page.tsx, archived/, create/
├── [id]/{layout,page}.tsx, [id]/{edit,adjust-amount,adjust-deadlines}/
└── @modal/{default, (.)archived, (.)create, (...)recurrences/[id]/{edit,adjust-*}}
```

### Árvore nova

```
domain/recurrences/
├── models/        recurrence.schema.ts (Summary, Details, Filters) · recurrence-form.schema.ts (campos base + refineDeadlines)
├── core/          recurrence-schedule.ts · recurrence-status.ts · recurrence-errors.ts (+specs)
├── infra/         instances.ts · mappers/{recurrence,recurrence-write}.mapper.ts
│                  repositories/{recurrence-prisma.repository,recurrence-prisma.queries}.ts
└── ui/
    ├── blocks/    recurrence-mobile-list.tsx · recurrence-drawer.tsx · recurrence-wizard/ (casca dialog+drawer, recebe steps)
    ├── components/ recurrence-avatar · recurrence-row · recurrence-status-badge
    │              recurrence-form/ (fields + nature, frequency-pills, frequency-select, day-month, weekday)
    ├── themes/    recurrence.ts
    └── messages.ts

domain/categories/   (somado ao que já existe)
├── models/        CategoryOptions (ex-RecurrenceCategoryOptions)
├── core/          describe-classification.ts
└── ui/blocks/category-classification/  fields · controls · steps · new-entity-steps · entity-combobox ·
                                        appearance-fields · use-classification-patch

components/entity-picker/   index.tsx + types.ts (sai de operations)

features/
├── recurrences-overview/    factory · use-cases/list-recurrences · actions/list-recurrences · schemas/
│                            view/{index,types,desktop/{hook,index},mobile/{hook,index}}
│                            blocks/recurrence-list/{desktop,mobile,types} · components/ · hooks/ · commands/
├── recurrence-profile/      factory · use-cases/{get-recurrence-details,get-recurrence-cycles,
│                            resolve-cycle-horizon,to-recurrence-cycle-item} · schemas/search-params
│                            view/{index,types,desktop,mobile} · blocks/{profile-card,cycles}/{desktop,mobile,types}
│                            components/ · hooks/ · commands/
├── archived-recurrences/    factory · use-cases/list-archived-recurrences
│                            view/{index,types,desktop,mobile} · components/ · hooks/ · commands/
├── create-recurrence/       factory · use-cases/{create-recurrence,get-form-options} · actions/ · schemas/
│                            view/{index,types,desktop,mobile} · components/steps/ · hooks/
├── update-recurrence/       factory · use-cases/{update-recurrence,get-recurrence,get-form-options} · actions/
│                            schemas/ · view/ · components/steps.ts · hooks/
├── adjust-recurrence-amount/     factory · use-cases/{adjust,get-recurrence} · actions/ · schemas/ · view/ · hooks/
├── adjust-recurrence-deadlines/  idem + components/fields.tsx
├── archive-recurrence/      factory · use-cases/ · actions/ · schemas/
├── restore-recurrence/      idem
└── set-recurrence-active/   idem

app/(private)/recurrences/   mesmas rotas, chamando factories; sai só [id]/layout.tsx
modules/recurrences/         apagado
```

### Classificação das features
| Tipo | Features |
| --- | --- |
| Tela | `recurrences-overview`, `recurrence-profile`, `archived-recurrences` (página e modal, mesma view) |
| Formulário (`@modal`) | `create-recurrence`, `update-recurrence` (rota `/edit`), `adjust-recurrence-amount`, `adjust-recurrence-deadlines` |
| Só confirmação / sem UI (`DEC-015`) | `archive-recurrence`, `restore-recurrence`, `set-recurrence-active` |
| Capacidade | nenhuma: as leituras repetidas são consulta + acesso (`DIR-APP-006`) |

### Arquivo por arquivo
| Origem (`modules/recurrences/…`) | Destino |
| --- | --- |
| `application/interfaces/*`, `infra/uow/*` | apagar (`Deps` locais, `runInTransaction` + `bind*Repository`) |
| `application/policies/recurrence.policy` | `domain/recurrences/core/recurrence-errors` (sobre `lib/domain-error`) |
| `application/services/…schedule.calculator` | `domain/recurrences/core/recurrence-schedule` |
| use cases `get-context-recurrences` | `list-recurrences` + `list-archived-recurrences` |
| use case `get-recurrence-profile` | `recurrence-profile` (e `get-recurrence` nas features de formulário) |
| demais use cases | a feature de mesmo nome, em `make*` |
| `infra/factories/recurrence.factory` | uma `factory.ts` por feature |
| `infra/mappers/recurrence{,-write}.mapper`, `repositories/recurrence-prisma.*` | `domain/recurrences/infra/` |
| `infra/mappers/recurrence-cycle-item.mapper` | `features/recurrence-profile/use-cases/to-recurrence-cycle-item` |
| `repositories/recurrence-cycle-list-prisma.queries` | apagar (repasse; a factory injeta `cycleQueries`) |
| `infra/mock/*` | apagar (`filterRecurrences` vira consulta no servidor) |
| `models/item`, `details`, `status` (tipos) | `domain/recurrences/models`; schemas de ação → `features/*/schemas` |
| `models/form` | base e prazos → domain; composição com classificação → `create-recurrence/schemas` |
| `models/edit`, `adjustment`, `cycle-filters` | `features/{update,adjust-*,recurrence-profile}/schemas` |
| `models/form-options` | `domain/categories/models` |
| `ui/actions/{create,update,archive,restore,set-active,adjust-*}` | `features/<op>/actions` |
| `ui/actions/{get-recurrences,get-profile,get-cycles,get-form-options}` | apagar (pages chamam a factory); entra `list-recurrences` para a rolagem infinita |
| `ui/components/recurrence-table/` | `recurrences-overview/components/recurrence-table/` |
| `ui/components/recurrence-filter/` | `recurrences-overview/components/` |
| `recurrence-list/`, `actions-drawer/` | `domain/recurrences/ui/blocks/` e `components/recurrence-row` |
| `archived-recurrences-list/` | apagar (usa a lista do domain) |
| `recurrence-profile-card`, `recurrence-cycle-filter/` | `recurrence-profile/components/` |
| `recurrence-form/` | prazos/nome/natureza → `domain/recurrences/ui`; classificação → `domain/categories/ui` |
| `recurrence-wizard/` | casca → domain; steps de criar/editar → cada feature; classificação/nova entidade → `domain/categories/ui` |
| `views/archive-*`, `restore-*` | apagar (`components/confirm-dialog`) |
| `views/adjust-*` | `features/adjust-recurrence-*/view` sobre `domain/agreements/ui` |
| `utils/classification` | `domain/categories/core` |
| `utils/form` | prazos → `domain/recurrences/core`; defaults → feature dona |
| `menu-actions/` | `commands/` de cada tela |
| `hooks/` | `features/*/hooks` (classification-patch → `domain/categories/ui`) |

### Árvore de UI por tela

**`recurrences-overview`**
- `view/`: compõe `RecurrenceListBlock` + `ConfirmDialog` (arquivar) + `useGlobalActions`.
- `blocks/recurrence-list` (seção com interação): desktop = busca, badges, tabela, modal de filtros; mobile = busca, badges, `RecurrenceMobileList` (linha + gaveta), rodapé de carregamento, gaveta de filtros. Estado: filtros abertos (item aberto fica no block do domain).
- `components/` (só props): `recurrence-table/{index,columns,empty}`, `search-bar`, `filter-fields`, `filter-modal`, `filter-drawer`, `load-more-footer`.
- hooks: base `use-recurrences-overview` (URL, comandos, confirmação, ativar/desativar); delta desktop (paginação) e mobile (rolagem infinita). Fatias: `list`, `commandContext`, `archiveContext`.

**`recurrence-profile`**
- `view/`: desktop = grade com `CyclesBlock` e `ProfileCardBlock`; mobile = `ProfileCardBlock` + `CyclesBlock`; diálogos arquivar/restaurar + `useGlobalActions`.
- `blocks/profile-card` (interação: ocultar valor): card; no desktop, também o filtro lateral de ciclos.
- `blocks/cycles` (interação: horizonte, item aberto, gaveta de filtros): desktop = `HorizonNavigatorDesktop`, badges, `CycleTable`; mobile = navegador, badges, `CycleList`, `CycleItemActionsDrawer`, gaveta de filtros.
- `components/`: `recurrence-profile-card`, `cycle-filter-sidebar`, `cycle-filter-drawer`, `profile-skeleton` (novo, `DIR-FE-012`).
- hooks: só `use-recurrence-profile` + `use-cycle-filters` (sem delta). Fatias: `profile`, `cycles`, `commandContext`, `archiveContext`, `restoreContext`.
- Muda o fluxo de dados: saem os dois hooks que rebuscam no cliente. A URL dirige o servidor (`useTransition`), como nas telas migradas.

**`archived-recurrences`**
- `view/`: `RecurrenceMobileList` nos dois viewports (como `archived-wallets`) + `ConfirmDialog` (restaurar). Sem block próprio.
- `components/empty-archived-recurrences`; hook `use-archived-recurrences`. Fatias: `list`, `restoreContext`.

**Formulários** (`view/` + hook em `hooks/`, sem delta)
- `create`/`update`: `view/` põe `Dialog`/`Drawer` com `RecurrenceWizard` (domain) e os steps da feature.
- `adjust-*`: `AdjustFormDialog`/`Drawer` de `domain/agreements/ui`, como `adjust-card-*`.

### Peças promovidas e comparação entre features
| Par | Destino |
| --- | --- |
| lista overview × arquivados | `domain/recurrences/ui/blocks/recurrence-mobile-list` |
| wizard criar × editar | casca no domain, steps por feature, sem prop `variant` (`DEC-026`) |
| prazos criar × ajustar prazos | `domain/recurrences/ui/components/recurrence-form` |
| classificação recorrências × `installments` | `domain/categories/ui` |
| confirmação arquivar (overview, perfil) e restaurar (perfil, arquivados) | `ui/messages.ts` + diálogo genérico |
| comandos da lista × do perfil | ficam separados: ações e contexto diferentes |

### Regras puras
- `domain/recurrences/core`: agenda (`resolveIsActive`, próximo vencimento), situação, descrição e defaults de prazos.
- `domain/categories/core`: `describeClassification`.
- Do use case de ciclos (~240 linhas) sai `resolve-cycle-horizon`, puro e com spec. Fica na feature, porque usa `CycleHorizonCalculator` de `cycles` e um domínio não importa valor de outro.

### Arestas
- **Usa:** `agreements` (domain base), `categories`, `cycles`, `movements` (domain, ligados na factory); `space` por `findSpaceAccess`; `auth` legado como nas features já migradas.
- **Consumidor:** só `modules/installments` (campos, steps e descrição de classificação, `CategoryOptions`); troca de import para `domain/categories`. `header`, `sidebar` e `account-link` usam só URLs.
- **Aresta nova na allowlist:** nenhuma prevista.

### Dados de outro domínio (`DIR-ARQ-024`)
| Valor | Dono | Onde é lido | Onde é ligado | Entra na consulta? |
| --- | --- | --- | --- | --- |
| Em atraso | `movements` | `domain/movements/infra` (`findOverdueBalanceIds`, hoje SQL em recurrences) | `recurrences-overview` e `recurrence-profile` | **sim**: filtro `ACTIVE`/`OVERDUE` → decisão D1 |
| Ciclos (previsto, pago, restante) | `cycles` | `cycleQueries` | `recurrence-profile` | não |
| Categoria (`SubcategoryOption`) | `categories` | join do próprio resumo; `toSubcategoryOption` injetado | factories de leitura | não (busca por nome já é join) |
| Opções de categoria | `categories` | `categoryQueries` | `create-` e `update-recurrence` | não |
| Valor e prazo vigentes | `agreements` | relação `agreement` + `core` (domínio base) | — | não |

### Seed
- Novo `recurrence-fixtures` (`test`, `dev`): ativa, em atraso, inativa, futura, `ONCE` (excluída), arquivada, a receber, semanal/mensal/anual e outro contexto (isolamento).
- `agreement-edge-cases` (já cobre semanal, arquivada, reajuste agendado) ganha: em atraso, ciclo parcial e pago, encerrada, mais de 10 itens (paginação) e um usuário sem recorrências (vazio).

### Dívida legada por etapa
| Etapa | Itens |
| --- | --- |
| 2 | `ARQ-008/009` (specs de caracterização, sem `return` precoce), isolamento entre contextos |
| 3 | `ARQ-001`, `ARQ-002`, `ARQ-012`; `date-fns` direto (`FE-017`) no que for para o domain |
| 4 | `ARQ-005`, `006`; herdados de `agreements` (ajustes em `make*`, datas civis) |
| 5 | `ARQ-007`, `FE-001`, `002`, `003`, `008`, `009` |
| 6 | `FE-004`, `005`, `006`, `007`, `011`, `012`, `014`, `015`, `017`, `020`, `023` |
| 7 | `ARQ-014` fecha como está: `update-recurrence` é uma intenção só (renomear/reclassificar) |

### Preparação para `operations` (`DEC-023`)
- `operations` não usa `recurrences`. O único ajuste lá é o import do `EntityPicker` (D2) e é mecânico.
- A escrita roda em transação alheia: `bindRecurrenceRepository(tx)`.
- Escolha e formulário já ficam em `domain/*/ui` só por props; a busca de ícones entra por prop.
- Inbox: fechar `OPS-003` se D2 for aprovada; registrar o ajuste de import.

### Dúvidas (propostas aprovadas com o mapa, 21/12/2026)

A D1 vira `DEC-028` em `decisions.md` na etapa 3.
- **D1. "Em atraso" filtrado no banco.** Proposta (vira `DEC-028`): `movements` expõe os ids em atraso do contexto; a consulta de recorrências aplica `id in/notIn` antes de paginar. O dono do razão não muda e a paginação vai para o servidor. Alternativa: `domain/recurrences/infra` lê o razão direto, ampliando a exceção da `DEC-019`.
- **D2. `EntityPicker`.** Já é usado por `operations`, `installments` e pela classificação de recorrências. Proposta: subir a base para `components/entity-picker` (trocando as classes de badge importadas de `cycles` por um mapa global). Os pickers de categoria/conta ficam em `operations`. Alternativa: aresta `domain/categories/ui` → `modules/operations` na allowlist.
- **D3. `category: SubcategoryOption` no resumo.** O schema atual importa valor de outro domínio, o que a `DIR-ARQ-018` proíbe. Proposta: `z.custom<SubcategoryOption>()` com `import type`. Pelo mesmo motivo, a composição dos campos de classificação fica nos `schemas/` das features.
- **D4. Seção "Regra de baixa" do backlog** (cartão padrão, projeção no cartão). Proposta: fica fora, porque é funcionalidade nova; vira tarefa própria depois.
- **D5. Recorrência com `endsAt` some da listagem** (a consulta exige `endsAt: null`, inclusive para o filtro "Inativas"). Proposta: preservar o comportamento e registrar no backlog.
- **D6. Arquivados mudam de visual** (exigido por `FE-023`/`DEC-016`): a linha passa a mostrar avatar e valor, e restaurar vai para a gaveta com confirmação.

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Herdado de `agreements`

- [x] Levar `adjust-recurrence-amount` e `adjust-recurrence-deadlines` (`application/use-cases/`, código novo no legado, exceção à `DIR-ARQ-017`) para uma feature cada, em `make*` com `runWithSpaceAccess` e factory própria, como os de `features/adjust-card-*`.
- [x] Compor os dois modais na view de cada feature, sobre `domain/agreements/ui` (`DEC-026`).
- [ ] Passar datas civis (`"YYYY-MM-DD"`) às calculadoras de `domain/agreements/core`, que ainda aceitam `Date` por causa do legado (`DIR-ARQ-002`). Quem migrar por último entre este módulo e `installments` tira o `Date |` das assinaturas.

## Regra de baixa (`DEC-024`, `DIR-DB-050`)

Depende da regra existir em `domain/agreements` (tarefa [`../settlement-rule.md`](../settlement-rule.md), ainda não iniciada).

- [ ] Cartão padrão por recorrência, declarado na regra (destino `CREDIT`), sem `TRANSFER` antecipado.
- [ ] Ponto f da `DEC-024`: quem grava o fato de cada ciclo no cartão quando ele acontece, e com qual `EntryType`.
- [ ] Ponto a da `DEC-024`: decidido que as recorrências futuras aparecem como previstas no cartão, calculadas na leitura e nunca gravadas (sem `EntryType` novo; a agregação da fatura não muda). Em aberto: onde a leitura é calculada, o contrato e como a tela mostra previstos e lançamentos.
- [ ] Repasse e reembolso automáticos de recorrências compartilhadas seguem a `DIR-DB-051`; a escrita entre contextos está em `operations/inbox.md` (`OPS-006`).

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- [x] `listRecurrencesByContextId` filtra `OVERDUE`/`ACTIVE` em memória e pagina no cliente

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [x] `new Date(startsAt/endsAt)` em `get-recurrence-cycles.use-case.ts` e `createdAt` como `z.union([z.string(), z.date()])` em `recurrence-profile.schema.ts`

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [x] `Update`, `Archive`, `Restore`, `SetActive`, `GetFormOptions`

### DIR-ARQ-006 — Retorno explícito em use cases

- [x] `Archive`, `Restore`, `SetActive`

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [x] `get-recurrences.action` sem parse; `get-recurrence-cycles.action` com `.parse` em `try/catch`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-009 — Isolamento de testes unitários e asserções obrigatórias em queries

- [x] `return;` precoce sem asserções em specs de queries

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [x] rotas `@modal`, `shared.ts` e 12 arquivos de `ui/` com `import type`

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [x] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_ — em `recurrences`, `update-recurrence` é uma intenção só (renomear e reclassificar)

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [x] `[id]/page.tsx`, `@modal/(.)archived/page.tsx`, `@modal/(.)create/page.tsx`, `@modal/(...)recurrences/[id]/{adjust-amount,adjust-deadlines,edit}/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [x] sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx` (perfil e ciclos); `notFound()` genérico sem log em `@modal/(...)recurrences/[id]/{adjust-amount,adjust-deadlines,edit}/page.tsx` _(o fallback para mock das páginas de formulário saiu na migração de `categories`)_

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] `[id]/page.tsx` usa `Number()` + `ErrorView` e mistura `safeParse` com `parseInt`/`trim`; 3 modais `[id]` (`adjust-amount`, `adjust-deadlines`, `edit`) usam `Number(id)` manual

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [x] `setTimeout(..., 300)` fora de helper global (`create`, `edit`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [x] `[id]/layout.tsx` pass-through (`return <>{children}</>`)

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [x] `archive-recurrence-modal/index.ts` e `restore-recurrence-modal/index.ts` sem hook/AdaptiveConfig; `recurrences-overview/shared.ts`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [x] `recurrences-overview/shared.ts` filtra no cliente com `filterRecurrences` do mock (`DIR-ARQ-012`); `desktop/hook.ts` e `mobile/hook.ts` fazem `.slice()` local

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `get-recurrences.action.ts` sem `safeParse` e sem retorno explícito; `get-recurrence-form-options.action.ts` sem retorno explícito; `get-recurrence-cycles.action.ts` com `try/catch` e `.parse()`

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `"layout"` nas 7 escritas (`create`, `update`, `archive`, `restore`, `set-active`, `adjust-amount`, `adjust-deadlines`)

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] omissão de `priority: "high"` em `archived-recurrences-list/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [x] sem Skeleton dedicado em `recurrence-profile/{desktop,mobile}/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [x] `actionsMenuContext` montado em `recurrences-overview/shared.ts` (`DIR-FE-006`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [x] `router.refresh()` após `restoreRecurrenceAction` em `recurrence-profile/{desktop,mobile}`; `archived-recurrences-list/index.tsx` restaura sem confirmação e chama `router.refresh()`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [x] `date-fns` direto em `day-month-picker.tsx`, `recurrence-form.utils.ts`, `use-recurrence-cycle-filters.ts`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] `adjust-recurrence-*`, `recurrence-profile/*`, `recurrences-overview/shared.ts` ← `movements`, `categories`, etc.

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [x] listas de arquivados (`archived-*-list/index.tsx`) com `ListItem` e botão de restaurar na própria linha. Restaurar vai para a gaveta, com confirmação (`DEC-016`). _(item compartilhado com `cards`, `wallets`, `recurrences`)_

## Notas

- **Nota de auditoria (`DIR-FE-008`):** todos os use cases por trás das actions com `try/catch` já capturam exceções internamente. Antes de remover o `try/catch` de `get-recurrence-cycles.action.ts`, trocar o `.parse()` por `.safeParse()` e corrigir o `error.message` no use case de perfil (`DIR-ARQ-004`).
- **Cobertura pendente:** teste dedicado de isolamento entre contextos em `recurrence-prisma.queries.spec.ts` (`DIR-ARQ-011`).

## Registro da etapa 6 (UI)

- **Docs do Next:** nenhum `@modal`/`default.tsx` mudou. Entrou `app/(private)/recurrences/[id]/loading.tsx` (`DIR-FE-012`), conforme `03-file-conventions/loading.md`; o `[id]/layout.tsx` pass-through saiu (`DIR-FE-005`).
- **Revisão das views:** só composição (blocks, diálogos de confirmação e `useGlobalActions`), sem estado.
- **Revisão dos blocks:** nenhum busca dados; recebem fatias do hook da view. Os passos dos wizards ficam em `features/{create,update}-recurrence/blocks/`, e a busca de ícones entra pelo hook.
- **Desvio de D2:** os pickers de categoria e subcategoria foram para `domain/categories/ui`, não ficaram em `operations`.
- **Ajustes de prazos e valor:** datas civis seguem com `Date |` nas calculadoras de `agreements/core` até `installments` migrar.
- **Erro achado no app rodando:** o hook do perfil estava definido em `view/index.ts` (módulo de servidor), e a page não conseguia passá-lo ao cliente. Typecheck, `check:rules` e testes não pegam esse caso; conferir abrindo a rota.

## Registro da etapa 7 (fechamento)

- `modules/recurrences` apagado; nenhum import restante; allowlist sem entradas do módulo; `recurrences` saiu dos campos "Legado que viola" de `.agents/rules/`.
- A regra de baixa (`DEC-024`) fica fora desta migração (D4). A D5 foi registrada como `BUG-006`.

## Registro da etapa 8 (validação)

Em 21/12/2026: `typecheck`, `check:rules`, `npm test` (397 + 382), integração (93), `build`, `check:seed` e `check:db` passam; o lint mantém os 98 erros anteriores à migração, nenhum novo. O banco foi resetado e semeado na etapa 2; o seed não mudou depois.

As rotas responderam no servidor de desenvolvimento, autenticadas com `fixture-recorrencias@teste.com`, como desktop e como celular, sem erro novo no log: `/recurrences`, `/recurrences/archived`, `/recurrences/create`, `/recurrences/[id]`, `/recurrences/[id]/{edit,adjust-amount,adjust-deadlines}`.

**Falta:** conferir no navegador, em desktop e mobile, cliques, modais interceptados (`@modal`), gavetas, filtros, paginação e rolagem infinita, envio dos formulários e layout. A etapa fica aberta até isso.

### Árvore final da UI

```
features/adjust-recurrence-amount
  hooks/use-adjust-recurrence-amount.ts
  view/content.ts
  view/desktop.tsx
  view/index.ts
  view/mobile.tsx
  view/types.ts
features/adjust-recurrence-deadlines
  hooks/use-adjust-recurrence-deadlines.ts
  view/content.ts
  view/desktop.tsx
  view/index.ts
  view/mobile.tsx
  view/types.ts
features/archived-recurrences
  commands/list.ts
  components/empty-archived-recurrences.tsx
  hooks/use-archived-recurrences.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/archive-recurrence
features/create-recurrence
  blocks/steps/basics.step.tsx
  blocks/steps/deadlines.step.tsx
  blocks/steps/index.ts
  blocks/steps/main.step.tsx
  blocks/steps/review.step.tsx
  blocks/steps/values.step.tsx
  components/form-defaults.ts
  hooks/use-create-recurrence.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/recurrence-profile
  blocks/cycles/desktop.tsx
  blocks/cycles/mobile.tsx
  blocks/cycles/types.ts
  blocks/profile-card/index.tsx
  commands/profile.ts
  commands/types.ts
  components/cycle-filter-drawer.tsx
  components/cycle-filter-sidebar.tsx
  components/profile-skeleton.tsx
  components/recurrence-profile-card.tsx
  hooks/use-cycle-filters.ts
  hooks/use-recurrence-profile.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/recurrences-overview
  blocks/recurrence-list/desktop.tsx
  blocks/recurrence-list/mobile.tsx
  blocks/recurrence-list/types.ts
  commands/list.ts
  commands/overview.ts
  commands/types.ts
  components/empty-recurrence-list.tsx
  components/filter-drawer.tsx
  components/filter-fields.tsx
  components/filter-modal.tsx
  components/load-more-footer.tsx
  components/recurrence-table/columns.tsx
  components/recurrence-table/empty.tsx
  components/recurrence-table/index.tsx
  components/search-bar.tsx
  hooks/use-recurrence-filters.ts
  hooks/use-recurrences-overview.ts
  view/desktop/hook.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/hook.ts
  view/mobile/index.tsx
  view/types.ts
features/restore-recurrence
features/set-recurrence-active
features/update-recurrence
  blocks/steps.ts
  hooks/use-update-recurrence.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
domain/recurrences/ui
  blocks/recurrence-drawer.tsx
  blocks/recurrence-mobile-list.tsx
  blocks/recurrence-wizard/dialog.tsx
  blocks/recurrence-wizard/drawer.tsx
  blocks/recurrence-wizard/types.ts
  components/recurrence-avatar.tsx
  components/recurrence-form/day-month-picker.tsx
  components/recurrence-form/fields.tsx
  components/recurrence-form/frequency-defaults.ts
  components/recurrence-form/frequency-pills.tsx
  components/recurrence-form/frequency-select.tsx
  components/recurrence-form/nature-picker.tsx
  components/recurrence-form/weekday-picker.tsx
  components/recurrence-row.tsx
  components/recurrence-status-badge.tsx
  messages.ts
  themes/recurrence.ts
domain/categories/ui/blocks/category-classification
  category-appearance-fields.tsx
  classification-controls.tsx
  classification-fields.tsx
  classification-steps.tsx
  entity-combobox.tsx
  new-entity-steps.tsx
  use-classification-patch.ts
```
