# Migração: `installments`

- **Status:** concluído (telas conferidas à mão em 22/12/2026)
- **Ordem:** 8
- **Depende de:** `agreements`, `categories` e `recurrences`; `space` e `auth` (legados, até o fim); UI: `entity-picker` de `operations`

## Destino previsto

- Ver "Mapa de destino".

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Mapa de destino

### Árvore atual

```
modules/installments/
├── application/
│   ├── interfaces/   installment-{repository,queries,uow}.interface
│   ├── policies/     installment.policy (+spec)
│   ├── services/     installment-{schedule,archive,deadlines,values-reconciliation}.calculator (+specs)
│   └── use-cases/    create · get-context-installments · get-installment-by-id · get-installment-form-options
│                     update-name · change-category · change-card · adjust-values · adjust-deadlines (+specs)
├── infra/
│   ├── factories/    installment.factory
│   ├── mappers/      installment · installment-write (+spec)
│   ├── mock/         installments.mock · installment-cycles.mock (+spec)
│   ├── repositories/ installment-prisma.{repository,queries} (+specs) · installment-summary.{view,cycle-parity}.spec
│   └── uow/          installment-prisma.uow
├── models/schemas/   item · form (+spec) · form-options · edit · category · card · values · deadlines · cycles
└── ui/
    ├── actions/      create · archive · update-name · change-category · change-card · adjust-values
    │                 adjust-deadlines · get-by-id · get-form-options
    ├── components/   action-modal-shell · actions-drawer · avatar · progress · status-badge · profile-card
    │                 card-form · category-form · edit-form · values-form/{index,preview-card}
    │                 deadlines-form/monthly-fields · filter/{index,search-bar,modal,drawer}
    │                 form/{fields,classification-fields,controls/{card-combobox,type-picker}}
    │                 list/{index,list-item,empty} · table/{index,columns,empty}
    │                 wizard/{index,dialog,types,steps/{index,main,mobile,classification,review}}
    ├── hooks/        use-installment-filters
    ├── menu-actions/ index · types · overview · list · profile
    ├── themes/       installment.themes
    ├── utils/        installment-form.utils (+spec)
    └── views/        installments-overview · installment-profile
                      {create,edit,archive}-installment-modal · change-installment-{card,category}-modal
                      adjust-installment-{values,deadlines}-modal

app/(private)/installments/
├── layout · page · create/ · [id]/{page, edit/, change-category/, change-card/, adjust-values/, adjust-deadlines/}
└── @modal/{default, (.)create, (...)installments/[id]/{edit,change-*,adjust-*}}
```

### Árvore nova

```
domain/installments/
├── models/      installment.schema (Summary, Filters) · installment-form.schema (campos base, MIN/MAX)
├── core/        installment-status · installment-errors (ex-policy) · installment-schedule
│                installment-archive-plan · installment-deadlines-plan · installment-values-plan (+specs)
├── infra/       instances · mappers/{installment,installment-write}.mapper (+spec)
│                repositories/installment-prisma.{repository,queries} (+specs)
└── ui/
    ├── blocks/      action-form/{dialog,drawer}
    ├── components/  installment-avatar · installment-status-badge · classification-rows · classification-steps
    └── themes/      installment

domain/cards/ui/references/card-entity-picker   (substitui o CustodyEntityPicker de operations)

features/
├── installments-overview/
│   ├── factory · use-cases/list-installments · actions/list-installments · schemas/list-installments
│   ├── view/{index,types,desktop/{hook,index},mobile/{hook,index}}
│   ├── blocks/installment-list/{desktop,mobile,types}
│   ├── components/  installment-table/{index,columns,empty} · installment-row · installment-drawer
│   │                installment-progress · empty-installment-list · search-bar
│   │                filter-{fields,modal,drawer} · load-more-footer
│   ├── hooks/       use-installments-overview · use-installment-filters
│   └── commands/    overview · list · types
├── installment-profile/
│   ├── factory · use-cases/{get-installment,get-installment-cycles} · schemas/search-params
│   ├── view/{index,types,desktop,mobile}
│   ├── blocks/{profile-card, parcels/{desktop,mobile,types}}
│   ├── components/  installment-profile-card · profile-skeleton
│   ├── hooks/       use-installment-profile
│   └── commands/    profile · types
├── create-installment/
│   ├── factory · use-cases/{create-installment,get-form-options} · actions/ · schemas/
│   ├── view/{index,types,desktop,mobile}
│   ├── blocks/installment-wizard/{dialog,drawer,steps/{index,main,mobile,review}}
│   ├── components/  form-fields · card-combobox · type-picker · form-defaults
│   └── hooks/
├── update-installment/             factory · use-cases/{update-installment-name,get-installment} · actions/ · schemas/
│                                   view/ · components/edit-form · hooks/
├── change-installment-category/    factory · use-cases/{change-category,get-installment,get-form-options} · actions/
│                                   schemas/ · view/ · components/category-form · hooks/
├── change-installment-card/        factory · use-cases/{change-card,get-installment,get-form-options} · actions/
│                                   schemas/ · view/ · components/card-form · hooks/
├── adjust-installment-values/      factory · use-cases/{adjust-values,get-installment} · actions/ · schemas/
│                                   view/ · components/{values-form,preview-card} · hooks/
├── adjust-installment-deadlines/   idem, com components/monthly-fields
└── archive-installment/            factory · use-cases/archive-installment · actions/ · schemas/

app/(private)/installments/   mesmas rotas, chamando as factories
modules/installments/         apagado
```

### Arquivo por arquivo (origem → destino)

| Origem (`modules/installments/`) | Destino |
| --- | --- |
| `application/interfaces/*`, `infra/uow/*` | apagar (`Deps` locais, `runInTransaction` + `bind*Repository`) |
| `application/policies`, `application/services` | `domain/installments/core` |
| use cases | a feature correspondente, em `make*`; `get-context-installments` → `list-installments` |
| `infra/factories` | uma `factory.ts` por feature |
| `infra/mappers`, `infra/repositories` | `domain/installments/infra` |
| `infra/mock/*` | apagar (ver D1 e D2) |
| `models/schemas/item` | tipos → `domain/models`; funções de status e progresso → `domain/core` |
| `models/schemas/{edit,category,card,values,deadlines,cycles,form-options}` | `features/<op>/schemas` |
| `models/schemas/form` | base → `domain/models`; composição com classificação → `create-installment/schemas` |
| `ui/actions/{get-by-id,get-form-options}` | apagar (a página chama a factory) |
| demais `ui/actions` | `features/<op>/actions` |
| `ui/components`, `ui/views`, `ui/hooks`, `ui/themes` | conforme a árvore nova |
| `views/archive-installment-modal` | apagar (`components/confirm-dialog`) |
| `ui/menu-actions` | `commands/` de cada tela |
| `ui/utils/installment-form.utils` | cálculos → `domain/core`; defaults → `create-installment/components` |

### Classificação das features
- **Tela:** `installments-overview`, `installment-profile`.
- **Formulário (`@modal`):** `create-`, `update-`, `change-installment-category`, `change-installment-card`, `adjust-installment-values`, `adjust-installment-deadlines`.
- **Só confirmação (`DEC-015`):** `archive-installment`.
- **Capacidade:** nenhuma.

### UI por tela
- **Overview:** `view/` = `InstallmentListBlock` + confirmação de arquivar + `useGlobalActions`. O block guarda filtros abertos e item da gaveta. Delta desktop = paginação; mobile = rolagem infinita. Fatias: `list`, `commandContext`, `archiveContext`.
- **Perfil:** `view/` = `ProfileCardBlock` (ocultar valor) + `ParcelsBlock` (horizonte, parcela aberta). Sem delta. Fatias: `profile`, `parcels`, `commandContext`. Reusa `HorizonNavigator*`, `CycleTable`, `CycleList` e `CycleItemActionsDrawer` de `domain/cycles/ui`.
- **Formulários:** `view/` + hook. Editar, categoria e cartão usam `action-form` do domain. Os dois ajustes também usam `action-form`: `AdjustFormDialog/Drawer` sempre acrescenta os campos de vigência, que parcelamento não tem. No mobile, o `wizard-drawer` é o `WizardDrawer` de `components/wizard`, não uma cópia.

**Comparação entre features (`DIR-FE-027`):** avatar, selo de status, invólucro dos modais, classificação (criar × trocar categoria) e seletor de cartão (criar × trocar cartão) sobem. Linha, gaveta, tabela e progresso têm uso único e ficam na feature. Antes de criar `classification-*`, conferir se os blocks de `domain/categories/ui` bastam sozinhos; a action de tradução de ícone entra por prop.

### Dados de outro domínio (`DIR-ARQ-024`)

| Valor | Dono | Onde é lido | Onde é ligado | Entra na consulta? |
| --- | --- | --- | --- | --- |
| Pago, consolidado, atraso, próximo vencimento | razão | view `vw_installment_summary` | `installments/infra` | **sim** (filtro de status): ver D3 |
| Cartão (nome, aparência) | `cards` | join do resumo | factories de leitura | filtro por id já está na view |
| Categoria | `categories` | join do resumo; `toSubcategoryOption` | factories de leitura | sim (busca por nome, é join) |
| Opções de categoria e cartão | `categories`, `cards` | queries deles | factories dos formulários | não |
| Regra de baixa | `agreements` | `domain/agreements/infra` | factory de `change-installment-card` | não (ver D4) |

### Arestas
- **Consumidores:** só as 8 páginas de `app/(private)/installments`. `operations` não usa o módulo.
- **Do módulo para o legado:** `auth` e `space` (ficam na allowlist). A aresta para `operations` some com o `card-entity-picker`.
- O plano previa dependência de `recurrences`; não há mais nenhum import.

### Preparação para `operations`
Escrita utilizável em transação alheia (`bindInstallmentRepository(tx)`); regras de cronograma e rateio em `domain/installments/core`; nada muda em `modules/operations`; nenhum item novo na inbox.

### Seed
Novo `installment-fixtures` (`test`, `dev`): em fatura e mês a mês, ativo, atrasado, quitado, parcialmente consolidado, totalmente consolidado, cartão trocado, arquivado, outro contexto. `ana-installments` ganha mais de 10 itens (paginação); um usuário sem parcelamentos cobre o vazio.

### Dívida legada por etapa
- **2:** `ARQ-008`, `ARQ-009`, D1.
- **3:** `ARQ-002` (e tirar o `Date |` das calculadoras de `agreements`), regra de baixa (D4).
- **4:** `ARQ-001`, `ARQ-005`.
- **5:** `FE-001`, `002`, `003`, `008`, `009`.
- **6:** `ARQ-012`, `FE-004`, `006`, `007`, `011`, `012`, `014` a `017`, `020`.

### O que pertence a `agreements`

O repositório de `installments` grava direto nas tabelas do acordo, repetindo o que `domain/agreements` já faz. Isso passa para o dono:

| Hoje em `installments` | Vai para |
| --- | --- |
| `upsert` de `cycleRule` em `adjustDeadlines` | `agreements` `saveRule` (já existe) |
| `agreementAmountEntry.createMany` em `adjustValues` | `addAmountEntry` (já existe) |
| `findFirst`/`findUnique` do acordo | `findContract` (já existe) |
| busca manual do `closingDay` vigente | regra pura de `agreement-ledger` |
| apagar regras futuras da cauda aberta | método novo no repositório de `agreements` |
| `agreement.update` de `endsAt` | método novo no repositório de `agreements` |
| `buildAgreementAmountAdjustmentDeltas` (só conta sobre o livro de valores) | `domain/agreements/core`, com o spec |
| `buildInstallmentAgreementCreate` monta o acordo à mão | `buildNewAgreement`, aceitando um segundo valor (resto da divisão) |

Os use cases de ajuste passam a orquestrar os dois repositórios na mesma transação (`bindInstallmentRepository` + `bindAgreementRepository`). `installments/infra` fica só com lançamentos e saldo. Nada muda no que é gravado; os specs da etapa 2 precisam provar isso antes da mudança. O cronograma de parcelas e a consolidação continuam em `installments`.

### Repetição de código (ajustes de `cards`, `recurrences` e `installments`)

**Entre `cards` e `recurrences`: a parte que pesa já é comum.** Formulário (`domain/agreements/ui`), cálculo (`planAmountAdjustment`, `planDeadlinesAdjustment`), vigência e fechamento do modal (`useRouteFormModal`). O que se repete:

| Repetição | Tamanho | Proposta |
| --- | --- | --- |
| Use cases de ajuste (cartão × recorrência), com o mesmo tipo `Tx` | 4 arquivos de 54 a 62 linhas; mudam a entidade, as mensagens e a checagem de "encerrada" | manter: juntar exigiria o domínio saber quem chama (`DEC-026`) |
| `get-card` idêntico em 3 features; `get-recurrence` em 4 | ~20 linhas cada | manter: é o que a `DIR-APP-006` manda (consulta + acesso) |
| `actions`, `factory`, `view/` | formato fixo | manter |

**`installments` não reaproveita esses ajustes:** não tem vigência, o ajuste de valor reescreve lançamentos e o de prazo só muda o dia. Compartilhar o cálculo seria forçado.

**Repetição que vale tratar nesta migração:**
1. Os 6 hooks de modal copiam o fechamento com `setTimeout` e o toast → `useRouteFormModal`.
2. A casca de drawer com wizard está copiada em `InstallmentWizardDrawer` → `WizardDrawer` (global, já pronto e sem uso).
3. Ajuste de vencimento, desktop × mobile: dia atual, campo do dia e prévia duplicados → uma função em `core/` e um `components/` de cada.
4. Ajuste de valores, desktop × mobile: sincronização parcela ↔ total e `formatMonthYear` duplicados → função em `domain/installments/core` e formatação única.

**Fora do escopo (tarefa à parte):** a mesma casca de drawer aparece em vários arquivos de `features/` (criar e editar cartão, carteira e recorrência) e em `AdjustFormDrawer`; todos poderiam usar o `WizardDrawer`.

Não proponho unificar `InstallmentActionDialog` com `AdjustFormDialog`: o cabeçalho e o rodapé são diferentes, e juntar mudaria o visual.

### Decisões do checkpoint (aprovadas em 21/12/2026)
- **D1. A lista de parcelas do perfil é simulada** (`MockGetInstallmentCyclesUseCase`: assume que as primeiras parcelas são as pagas e inventa o fechamento da fatura). Código novo não pode importar mock (`DIR-ARQ-012`). *Decisão:* ligar ao banco na etapa 2, com spec, usando `listParcelsStatus`. **Muda o que aparece** (datas, situação e fatura passam a ser os reais).
- **D2. Arquivar é simulado** (avisa "simulação" e não grava). *Decisão:* manter igual, como use case sem escrita em `archive-installment`; o arquivamento real vira tarefa própria, porque mexe no razão.
- **D3. Filtrar status no servidor** compara colunas (`pagas >= total`), o que o Prisma não faz no `where`. *Decisão:* SQL parametrizado sobre a view em `repositories/`, com `contextId` (`DIR-ARQ-011`), sem migração.
- **D4. Regra de baixa** (`DEC-024`): *decisão:* a troca de cartão passa a decidir "em fatura" pela regra; a view continua lendo o `TRANSFER`, pois os dois coincidem pela invariante.

## Herdado de `agreements`

- [x] Passar datas civis (`"YYYY-MM-DD"`) às calculadoras de `domain/agreements/core`, que ainda aceitam `Date` por causa do legado (`DIR-ARQ-002`). Quem migrar por último entre este módulo e `recurrences` tira o `Date |` das assinaturas.

## Regra de baixa (`DEC-024`, `DIR-DB-050`)

A regra já existe em `domain/agreements` e a criação e a troca de cartão a gravam (tarefa [`../settlement-rule.md`](../settlement-rule.md)). Falta ler por ela.

- [x] _(troca de cartão, D4; a view continua lendo o `TRANSFER`)_ O cartão e o tipo (em fatura × mês a mês) passam a vir da regra. Hoje são deduzidos dos `TRANSFER` (`ChangeInstallmentCardUseCase` usa `hasCardTransfer`; `vw_installment_summary` deduz `cardBalanceId`).
- [x] Criação em fatura: grava a regra (destino = cartão) e os N `TRANSFER` antecipados na mesma transação.
- [x] Troca de cartão: grava a versão nova da regra e refaz os `TRANSFER` das parcelas em aberto, na mesma transação (hoje pela UoW legada; ao migrar, manter).
- [x] _(continua lendo o `TRANSFER`)_ `vw_installment_summary.cardBalanceId`: decidir se passa a ler a regra ou continua lendo o `TRANSFER` (com a invariante, os dois coincidem).
- [x] Specs a ajustar: `installment-prisma.repository.spec.ts`, `change-installment-card.use-case.spec.ts`, `installment-summary.view.spec.ts`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-001 — Paginação no servidor com exceção para séries temporais

- [x] `listInstallmentsByContextId` filtra `type`/`status`/`q` em memória e pagina no cliente

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [x] `toDay` usando `format(date, "yyyy-MM-dd")` em fuso local

### DIR-ARQ-005 — Log padronizado de falha de acesso e permissão

- [x] `change-category`, `get-by-id`, `get-form-options`, `update-name`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-009 — Isolamento de testes unitários e asserções obrigatórias em queries

- [x] `return;` precoce sem asserções em specs de queries

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [x] 3 rotas `@modal` e `shared.ts`

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [x] `@modal/(.)create/page.tsx`, `@modal/(...)installments/[id]/{adjust-deadlines,adjust-values,change-card,change-category,edit}/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [x] fallback para mock em `@modal/(.)create/page.tsx` e `change-category/page.tsx` (`DIR-ARQ-012`); `notFound()` genérico sem log nos 5 modais `[id]` (`adjust-deadlines`, `adjust-values`, `change-card`, `change-category`, `edit`) _(o fallback para mock das páginas de formulário saiu na migração de `categories`)_

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] `Number(id)`/`Number.isInteger` nos 5 modais `[id]`

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [x] `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `adjust-values`, `adjust-deadlines`, `change-card`, `change-category`)

### DIR-FE-006 — Estrutura de views com AdaptiveConfig e lógica comum em hooks/

- [x] `archive-installment-modal/index.ts` sem hook/AdaptiveConfig; `installments-overview/shared.ts`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [x] `page.tsx` ignora `searchParams`; `installments-overview/shared.ts` filtra com `filterInstallments` do mock (`DIR-ARQ-012`); `desktop/hook.ts` e `mobile/hook.ts` fazem `.slice()` local

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `adjust-installment-deadlines` e `archive-installment` mockadas sem Factory + `id` manual; `adjust-installment-values`, `change-installment-card`, `change-installment-category`, `update-installment-name`, `get-installment-by-id` com `id` sem `safeParse`; `get-installment-form-options.action.ts` sem retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `"layout"` em 5 escritas + revalidação cross-module (`/cards`, `/categories`) sem comentário em `adjust-installment-values`, `change-installment-card`, `change-installment-category`, `update-installment-name` (`create` tem comentários, mas usa `"layout"`)

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] actions no cliente sem `catch`/toast genérico em `installments/ui/views/{adjust-deadlines,adjust-values,change-card,change-category,edit}-modal/hook.ts` e `installments-overview/shared.ts`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [x] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `installment-action-modal-shell.tsx`

_Fechado assim:_ a casca (`domain/installments/ui/blocks/action-form`) guarda o estado de envio e de validade; o formulário o alimenta com `formState.isSubmitting`. Não há mais prop opcional para esquecer.

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [x] `actionsMenuContext` montado em `installments-overview/shared.ts` (`DIR-FE-006`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [x] `?archive=` manual em `installments-overview/shared.ts`

### DIR-FE-016 — Centralização de temas e rótulos de status

- [x] cores inline em `installment-progress.tsx`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [x] `date-fns` direto em `installment-values-form/preview-card.tsx`, `adjust-installment-values-modal/mobile/index.tsx`, `installment-form.utils.ts`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] ← `movements`, `operations`, `recurrences`, `agreements`

## Revisão da UI (etapa 6)

Autorrevisão das views e blocks contra `DIR-FE-025` a `032`:

- **Views sem estado nem JSX de detalhe:** as oito views só compõem blocks, diálogos globais e `useGlobalActions`; `check:rules` (`DIR-FE-032/state-in-view`) passa. O estado de interface mora nos blocks (`InstallmentListMobile`: filtros abertos e item da gaveta; `ValuesWizardMobile`: resumo ao vivo; casca `action-form`: envio e validade).
- **Hook base + delta:** só a listagem tem delta (desktop paginado pela URL, mobile com rolagem infinita por `listInstallmentsAction`). Perfil e formulários usam o mesmo hook nos dois viewports; os formulários em etapas montam os passos no bloco mobile.
- **Fatias:** listagem `list`, `commandContext`, `archiveContext`, `archiveCounts`; perfil `profile`, `parcels`, `commandContext`.
- **Confirmação de arquivar:** `components/confirm-dialog` (texto da gaveta mobile e do diálogo desktop preservados; `descriptionAfter` passou a aceitar `ReactNode` e `useConfirmAction` ganhou `successType: "info"` para manter o aviso de simulação).
- **Comandos:** um arquivo por superfície em `commands/`; a edição e os ajustes abrem por `href` (`useModalHref`), sem `router.push` no hook.
- **Linha × painel:** o mapa de `installment-row.tsx` foi mantido e confere com `installment-drawer.tsx` (pago × total, origem, parcelas, compra no painel; cartão e categoria em `Links`).
- **Repetição tratada:** os seis hooks de modal viraram `useRouteFormModal`; `InstallmentWizardDrawer` saiu e o mobile usa o `WizardDrawer` global; dia atual de vencimento (`getCurrentDueDay`), campo do dia (`DueDayInput`) e "antes → depois" (`DateChange`) são únicos; a sincronização parcela ↔ total está em `domain/installments/core/installment-values-sync` (com spec) e a formatação mês/ano em `formatCivilMonthYear`; `ScopeControl` e `EditModeToggle` são únicos por feature.

Desvios do mapa aprovado:

- Sem `blocks/installment-wizard/drawer` em `create-installment`: a view mobile usa o `WizardDrawer` global direto.
- `InstallmentDialogWizard` (genérico) foi para `domain/installments/ui/blocks/installment-wizard/dialog`, porque criar e trocar categoria o usam. O mapa previa uma cópia em cada feature.
- Classificação genérica (`classificationRow` e passos) ficou em `domain/categories/ui/blocks/category-classification/generic-classification`, e não em `domain/installments/ui/components`: um domínio não importa a UI de outro (`DIR-ARQ-018`) e `references/` não pode importar blocks (`DIR-FE-025`). Os blocos de categorias bastaram sem criar `classification-rows`/`classification-steps` em `installments`.
- `profile-skeleton` não foi criado: o perfil carrega no servidor e não tem estado de carregamento no cliente (criar um mudaria o que o usuário vê).
- `card-form` e o passo de cartão do mobile ainda divergem no texto (cada um com a sua redação); não foram unificados para não mudar o que aparece.

## Validação (etapa 8)

Rodado em 21/12/2026 na branch `refat/agreements`:

- `npm run typecheck`, `npm run check:rules` (sem violação nova, allowlist em dia), `npm test` (legado e Vitest), `npm run test:integration` (20 arquivos, 141 testes) e `npm run build`: verdes.
- `npm run lint`: 130 problemas (98 erros), os mesmos de antes da migração, todos fora do módulo (`modules/operations`, `types/`); nenhum arquivo tocado aqui tem erro.
- `npm run db:seed:reset`, `check:seed` e `check:db`: verdes (duas verificações puladas por `BUG-003`, já conhecido).
- **Telas conferidas à mão em desktop e mobile: não feito.** Esta validação não abriu o app no navegador. Ficam pendentes, com o seed (`ana-installments`, usuário sem parcelamentos): `/installments` (paginação, filtros na URL, busca, vazio, rolagem infinita no mobile, gaveta, arquivar), `/installments/[id]` (horizonte, parcelas, comandos), `/installments/create` e os modais `edit`, `change-category`, `change-card`, `adjust-values`, `adjust-deadlines`, abertos pela lista e pelo perfil (direto e interceptado), nos dois viewports. Por isso o status do tracker continua "em validação".

### Árvore final da UI

`domain/installments/ui`:

```
  blocks/action-form/dialog.tsx
  blocks/action-form/drawer.tsx
  blocks/action-form/types.ts
  blocks/action-form/use-action-form-binding.ts
  blocks/installment-wizard/dialog.tsx
  components/form-grid.ts
  components/installment-avatar.tsx
  components/installment-status-badge.tsx
  messages.tsx
  themes/installment.ts
```

Features:

```
features/installments-overview
  actions/list-installments.action.ts
  blocks/installment-list/desktop.tsx
  blocks/installment-list/mobile.tsx
  blocks/installment-list/types.ts
  commands/list.ts
  commands/overview.ts
  commands/types.ts
  components/empty-installment-list.tsx
  components/filter-drawer.tsx
  components/filter-fields.tsx
  components/filter-modal.tsx
  components/installment-drawer.tsx
  components/installment-progress.tsx
  components/installment-row.tsx
  components/installment-table/columns.tsx
  components/installment-table/empty.tsx
  components/installment-table/index.tsx
  components/load-more-footer.tsx
  components/search-bar.tsx
  factory.ts
  hooks/use-installment-filters.ts
  hooks/use-installments-overview.ts
  schemas/list-installments.schema.ts
  use-cases/list-installments.use-case.ts
  view/desktop/hook.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/hook.ts
  view/mobile/index.tsx
  view/types.ts
features/installment-profile
  blocks/parcels/desktop.tsx
  blocks/parcels/mobile.tsx
  blocks/parcels/types.ts
  blocks/profile-card/index.tsx
  commands/profile.ts
  commands/types.ts
  components/installment-profile-card.tsx
  factory.ts
  hooks/use-installment-profile.ts
  schemas/search-params.schema.ts
  use-cases/get-installment-cycles.use-case.ts
  use-cases/get-installment.use-case.ts
  use-cases/to-installment-cycle.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/create-installment
  actions/create-installment.action.ts
  blocks/installment-wizard/steps/classification.ts
  blocks/installment-wizard/steps/index.ts
  blocks/installment-wizard/steps/main.ts
  blocks/installment-wizard/steps/mobile.ts
  blocks/installment-wizard/steps/review.tsx
  components/card-combobox.tsx
  components/form-defaults.ts
  components/form-fields.tsx
  components/type-picker.tsx
  factory.ts
  hooks/use-create-installment.ts
  schemas/create-installment.schema.ts
  schemas/form-options.schema.ts
  use-cases/create-installment.use-case.ts
  use-cases/get-form-options.use-case.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/update-installment
  actions/update-installment-name.action.ts
  components/edit-form.tsx
  factory.ts
  hooks/use-update-installment.ts
  schemas/update-installment-name.schema.ts
  use-cases/get-installment.use-case.ts
  use-cases/update-installment-name.use-case.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/change-installment-category
  actions/change-installment-category.action.ts
  blocks/category-wizard/desktop.tsx
  blocks/category-wizard/mobile.tsx
  blocks/category-wizard/steps.tsx
  blocks/category-wizard/types.ts
  components/scope-control.tsx
  factory.ts
  hooks/use-change-installment-category.ts
  schemas/change-installment-category.schema.ts
  use-cases/change-installment-category.use-case.ts
  use-cases/get-form-options.use-case.ts
  use-cases/get-installment.use-case.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/change-installment-card
  actions/change-installment-card.action.ts
  blocks/card-wizard/mobile.tsx
  blocks/card-wizard/steps.tsx
  blocks/card-wizard/types.ts
  components/card-form.tsx
  factory.ts
  hooks/use-change-installment-card.ts
  schemas/change-installment-card.schema.ts
  use-cases/change-installment-card.use-case.ts
  use-cases/get-form-options.use-case.ts
  use-cases/get-installment.use-case.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/adjust-installment-values
  actions/adjust-installment-values.action.ts
  blocks/values-wizard/mobile.tsx
  blocks/values-wizard/steps.tsx
  blocks/values-wizard/types.ts
  components/amount-step-control.tsx
  components/count-step-control.tsx
  components/edit-mode-toggle.tsx
  components/live-summary.ts
  components/preview-card.tsx
  components/values-form.tsx
  components/values-summary-badge.tsx
  factory.ts
  hooks/use-adjust-installment-values.ts
  schemas/adjust-installment-values.schema.ts
  use-cases/adjust-installment-values.use-case.ts
  use-cases/get-installment.use-case.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/adjust-installment-deadlines
  actions/adjust-installment-deadlines.action.ts
  blocks/deadlines-wizard/mobile.tsx
  blocks/deadlines-wizard/steps.tsx
  blocks/deadlines-wizard/types.ts
  components/date-change.tsx
  components/due-day-input.tsx
  components/monthly-fields.tsx
  factory.ts
  hooks/use-adjust-installment-deadlines.ts
  schemas/adjust-installment-deadlines.schema.ts
  use-cases/adjust-installment-deadlines.use-case.ts
  use-cases/get-installment.use-case.ts
  view/desktop/index.tsx
  view/index.ts
  view/mobile/index.tsx
  view/types.ts
features/archive-installment
  actions/archive-installment.action.ts
  factory.ts
  schemas/archive-installment.schema.ts
  use-cases/archive-installment.use-case.ts
```
