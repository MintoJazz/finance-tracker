# Migração: `cards`

- **Status:** concluído (retrospectiva escrita) (mapa aprovado, com as três propostas das dúvidas)
- **Ordem:** 4
- **Depende de:** `cycles`, `movements`, `space` (migrados ou em `domain/`); `agreements` e `operations` (legados, por aresta)

## Destino previsto

- Ver "Mapa de destino".

## Mapa de destino

> Aprovado na etapa 1. `M/` = `modules/cards/`, `D/` = `domain/cards/`, `F/` = `features/`, `A/` = `app/(private)/cards/`.

### Árvore atual

```text
modules/cards/
├── models/                card, card-details, card-adjustment (.schema)
├── application/
│   ├── interfaces/        card-queries, card-repository, card-statement-queries
│   └── use-cases/         create-card, update-card, archive-card, restore-card,
│                          get-context-cards, get-card-by-id, get-card-profile,
│                          get-card-statement (+spec), get-cycle-detail (+spec)
├── infra/
│   ├── factories/         card.factory
│   ├── mappers/           card.mapper (+spec)
│   └── repositories/      card-prisma.queries (+spec), card-prisma.repository
└── ui/
    ├── actions/           create, update, archive, restore, adjust-card-limit, adjust-card-deadlines,
    │                      get-cards, get-card-by-id, get-card-profile, get-cycle-detail,
    │                      get-cycle-movement-entries
    ├── components/
    │   ├── card-list/             index, list-item, empty
    │   ├── card-table/            index, columns, empty
    │   ├── card-actions-drawer/
    │   ├── archived-cards-list/
    │   ├── card-form/             index, fields, types
    │   ├── card-wizard/           index, types, steps/{basics,limit,cycle,review,index}
    │   ├── card-adjust-form/      fields
    │   └── card-profile/          card-limit-progress, skeletons/profile-skeleton
    ├── menu-actions/      overview, list, profile (+spec), types, index
    └── views/
        ├── cards-overview/               index, types, desktop/{index,hook}, mobile/{index,hook}
        ├── card-profile/                 index, types, invoice-summary-labels,
        │                                 desktop/{index,hook}, mobile/{index,hook}, hooks/use-card-profile-data
        ├── cycle-statement/              types, desktop/{index,hook}, mobile/{index,hook},
        │                                 hooks/{use-cycle-detail-data, use-cycle-movements-paginated,
        │                                        use-movement-entry-filters}
        ├── create-card-modal/            index, types, hook, desktop, mobile
        ├── edit-card-modal/              index, types, hook, desktop, mobile
        ├── adjust-card-limit-modal/      index, types, hook, desktop, mobile
        ├── adjust-card-deadlines-modal/  index, types, hook, desktop, mobile
        ├── archive-card-modal/           index, types, hook, desktop, mobile
        └── restore-card-modal/           index, types, hook, desktop, mobile

app/(private)/cards/
├── layout.tsx, page.tsx
├── create/page
├── archived/page
├── @modal/
│   ├── default
│   ├── (.)create/page
│   ├── (.)archived/page
│   └── (.)[id]/{default, edit/page}
└── [id]/
    ├── layout, page
    ├── edit/page, adjust-limit/page, adjust-deadlines/page
    └── @modal/{default, (.)edit, (.)adjust-limit, (.)adjust-deadlines}
```

### Árvore nova

```text
domain/cards/
├── models/                card.schema, card-details.schema
├── core/                  card-limit (+spec), card-update (+spec)
├── infra/
│   ├── instances.ts
│   ├── mappers/           card.mapper (+spec)
│   └── repositories/      card-prisma.queries (+integration.spec), card-prisma.repository
└── ui/
    ├── components/        card-row, day-input, card-form/{index,fields,types}
    ├── blocks/            card-mobile-list, card-drawer, card-wizard/
    └── messages.ts

domain/cycles/core/        + resolve-cycle-detail (+spec)

features/
├── cards-overview/
│   ├── factory.ts
│   ├── use-cases/         list-cards (+spec)
│   ├── actions/           list-cards
│   ├── schemas/           list-cards
│   ├── view/              index, types, desktop/{index,hook}, mobile/{index,hook}
│   ├── blocks/card-list/  desktop, mobile, types
│   ├── components/        card-table/, card-search, empty-card-list, load-more-footer
│   ├── hooks/             use-cards-overview
│   └── commands/          overview, list, types
├── card-profile/
│   ├── factory.ts
│   ├── use-cases/         get-card-details, get-card-cycle-detail, list-card-statement-entries (+specs)
│   ├── actions/           list-card-statement-entries
│   ├── schemas/           card-profile-search-params, list-card-statement-entries
│   ├── view/              index, types, desktop/{index,hook}, mobile/{index,hook}
│   ├── blocks/            profile-card/, invoice/{desktop,mobile,types,labels}
│   ├── components/        card-limit-progress, profile-skeleton
│   ├── hooks/             use-card-profile, use-statement-filters, use-statement-infinite
│   └── commands/          profile (+spec), types
├── archived-cards/
│   ├── factory.ts
│   ├── use-cases/         list-archived-cards (+spec)
│   ├── view/              index, types, desktop, mobile
│   ├── components/        empty-archived-cards
│   ├── hooks/             use-archived-cards
│   └── commands/          list
├── create-card/
│   ├── factory.ts, use-cases/create-card (+spec), actions/, schemas/
│   └── view/{index,types,desktop,mobile}, hooks/use-create-card-modal
├── update-card/
│   ├── factory.ts, use-cases/{get-card,update-card} (+specs), actions/, schemas/
│   └── view/{index,types,desktop,mobile}, hooks/use-update-card-modal
├── adjust-card-limit/
│   ├── factory.ts, use-cases/get-card (+spec), actions/, schemas/
│   └── view/, components/fields, hooks/use-adjust-card-limit-modal
├── adjust-card-deadlines/
│   ├── factory.ts, use-cases/get-card (+spec), actions/, schemas/
│   └── view/, components/fields, hooks/use-adjust-card-deadlines-modal
├── archive-card/          factory.ts, use-cases/ (+spec), actions/, schemas/
└── restore-card/          factory.ts, use-cases/ (+spec), actions/, schemas/

app/(private)/cards/
├── layout.tsx, page.tsx
├── create/page
├── archived/page
├── @modal/
│   ├── default
│   ├── (.)create/page
│   ├── (.)archived/page
│   └── (...)cards/[id]/{edit, adjust-limit, adjust-deadlines}/page
└── [id]/
    ├── page, loading
    └── edit/page, adjust-limit/page, adjust-deadlines/page
```

### Features

| Feature | Tipo | Use cases | Actions |
| --- | --- | --- | --- |
| `cards-overview` | tela | `list-cards` | `list-cards` (páginas seguintes no mobile) |
| `card-profile` | tela | `get-card-details`, `get-card-cycle-detail`, `list-card-statement-entries` | `list-card-statement-entries` (rolagem no mobile) |
| `archived-cards` | tela | `list-archived-cards` | — |
| `create-card` | formulário (`@modal`) | `create-card` | `create-card` |
| `update-card` | formulário (`@modal`) | `get-card`, `update-card` | `update-card` |
| `adjust-card-limit` | formulário (`@modal`) | `get-card` (o ajuste é de `agreements`) | `adjust-card-limit` |
| `adjust-card-deadlines` | formulário (`@modal`) | `get-card` (o ajuste é de `agreements`) | `adjust-card-deadlines` |
| `archive-card` | só confirmação | `archive-card` | `archive-card` |
| `restore-card` | só confirmação | `restore-card` | `restore-card` |

Nenhuma capacidade. O `get-card` repetido em três features é consulta mais checagem de acesso, composta em cada uma (`DIR-APP-006`, mesmo precedente de `update-wallet`); "arquivado não edita" continua na page.

### Arquivo por arquivo

| Origem | Destino |
| --- | --- |
| `M/models/card.schema.ts` | `D/models/card.schema.ts` (entidade, `CardSummary`, `CardFormSchema`); `Create/Update/Archive/Restore*` vão para `F/<op>/schemas/` |
| `M/models/card-details.schema.ts` | `D/models/card-details.schema.ts`; `GetCardProfileSchema` apagar (a page usa `IdParamSchema`) |
| `M/models/card-adjustment.schema.ts` | `F/adjust-card-limit/schemas/` e `F/adjust-card-deadlines/schemas/` |
| `M/infra/repositories/card-prisma.queries.ts` (+spec) | `D/infra/repositories/`; `listActiveCards`/`listCardOptions` continuam (usados por `operations` e `installments`); o spec vira `.integration.spec.ts` |
| `M/infra/repositories/card-prisma.repository.ts` | `D/infra/repositories/`; o `$transaction` interno sai (ver "Aplicação") |
| `M/infra/mappers/card.mapper.ts` (+spec) | `D/infra/mappers/`; a regra de limite sai para `D/core/` |
| `M/infra/factories/card.factory.ts` | apagar: `D/infra/instances.ts` + uma `factory.ts` por feature |
| `M/application/interfaces/*` (3) | apagar (`DIR-ARQ-019`): viram `Deps` |
| `M/application/use-cases/create-card` | `F/create-card/use-cases/` |
| `…/update-card` | `F/update-card/use-cases/` |
| `…/archive-card`, `…/restore-card` | `F/archive-card/`, `F/restore-card/` |
| `…/get-context-cards` | `F/cards-overview/use-cases/list-cards` e `F/archived-cards/use-cases/list-archived-cards` |
| `…/get-card-by-id` | `get-card` de `update-card`, `adjust-card-limit`, `adjust-card-deadlines` |
| `…/get-card-profile` | `F/card-profile/use-cases/get-card-details` |
| `…/get-card-statement` (+spec) | `F/card-profile/use-cases/list-card-statement-entries` |
| `…/get-cycle-detail.usecase` (+spec) | `F/card-profile/use-cases/get-card-cycle-detail`, devolvendo `CycleDetail` |
| `M/ui/actions/{create,update,archive,restore,adjust-limit,adjust-deadlines}` | `F/<op>/actions/` |
| `M/ui/actions/get-cards` | `F/cards-overview/actions/list-cards` |
| `M/ui/actions/get-cycle-movement-entries` | `F/card-profile/actions/list-card-statement-entries` |
| `M/ui/actions/{get-card-by-id,get-card-profile,get-cycle-detail}` | apagar: a Server Page chama a factory e passa por props (`DIR-FE-019`) |
| `M/ui/components/card-list/{index,list-item}` | `D/ui/blocks/card-mobile-list`, `D/ui/components/card-row` |
| `M/ui/components/card-list/empty`, `card-table/*` | `F/cards-overview/components/` |
| `M/ui/components/card-actions-drawer` | `D/ui/blocks/card-drawer` |
| `M/ui/components/card-form/*` | `D/ui/components/card-form/` |
| `M/ui/components/card-wizard/**` | `D/ui/blocks/card-wizard/` |
| `M/ui/components/card-adjust-form/fields` | dividido entre `F/adjust-card-limit/components/` e `F/adjust-card-deadlines/components/` |
| `M/ui/components/card-profile/card-limit-progress` | `F/card-profile/components/` |
| `M/ui/components/card-profile/skeletons/profile-skeleton` | `F/card-profile/components/` |
| `M/ui/components/archived-cards-list` | apagar: substituída pela view de `archived-cards` |
| `M/ui/menu-actions/overview`, `list` | `F/cards-overview/commands/{overview,list,types}`; `F/archived-cards/commands/list` (só restaurar) |
| `M/ui/menu-actions/profile` (+spec) | `F/card-profile/commands/{profile,types}` (spec em Vitest) |
| `M/ui/menu-actions/{index,types}` | apagar: os tipos vão junto de cada `commands/`; o contrato das ações do item vai para `D/ui/blocks/card-drawer` |
| `M/ui/views/cards-overview/**` | `F/cards-overview/{view,hooks,blocks}` |
| `M/ui/views/card-profile/**` | `F/card-profile/{view,hooks,blocks}`; `use-card-profile-data` apagar; `invoice-summary-labels` vai para `blocks/invoice/` |
| `M/ui/views/cycle-statement/**` | `F/card-profile/blocks/invoice/` + hooks; `use-cycle-detail-data` apagar (o ciclo vem da Server Page); `use-cycle-movements-paginated` dividido entre o `desktop/hook` e `hooks/use-statement-infinite`; `use-movement-entry-filters` → `hooks/use-statement-filters` |
| `M/ui/views/create-card-modal/**` | `F/create-card/{view,hooks}` |
| `M/ui/views/edit-card-modal/**` | `F/update-card/{view,hooks}` |
| `M/ui/views/adjust-card-{limit,deadlines}-modal/**` | `F/adjust-card-{limit,deadlines}/{view,hooks}` |
| `M/ui/views/{archive,restore}-card-modal/**` | apagar: `components/confirm-dialog` + `useConfirmAction` (`DEC-015`) |

### Rotas

| Rota | Destino |
| --- | --- |
| `A/layout.tsx`, `@modal/default.tsx` | ficam (único slot, na raiz) |
| `A/page.tsx`, `[id]/page.tsx`, `archived/page.tsx` | chamam só a factory da feature da tela; params com `safeParse`; `[id]` ganha `loading.tsx` |
| `A/create/page.tsx`, `[id]/{edit,adjust-limit,adjust-deadlines}/page.tsx` | ficam como entrada direta (tela de fundo + modal) |
| `A/@modal/(.)create`, `(.)archived` | ficam, apontando para as features |
| `A/@modal/(.)[id]/edit` | move para `@modal/(...)cards/[id]/edit` (como em `wallets`) |
| `A/[id]/@modal/(.)adjust-{limit,deadlines}` | movem para `@modal/(...)cards/[id]/adjust-{limit,deadlines}` |
| `A/[id]/@modal/{default,(.)edit}`, `A/[id]/layout.tsx`, `A/@modal/(.)[id]/default.tsx` | apagar (`DIR-FE-004`, `DIR-FE-005`); conferir a doc do Next antes (etapa 6) |

### Domain

```
domain/cards/
├── models/   card.schema, card-details.schema
├── core/     card-limit (usado, disponível, percentual e uso alto) (+spec)
│             card-update (o que muda ao editar: nome, delta de limite, regra do dia) (+spec)
├── infra/    instances.ts (makeCardQueries(sumByBalance, ledger), cardRepository, bindCardRepository)
│             mappers/card.mapper (+spec), repositories/{queries,repository}
└── ui/       components/{card-row, day-input, card-form/}, blocks/{card-mobile-list, card-drawer, card-wizard/}, messages.ts
```

`domain/cycles/core` ganha `resolve-cycle-detail` (+spec): a parte pura do use case de 254 linhas (período de referência, vizinhança e validação). O use case fica só com acesso, leituras e montagem.

### Árvore de UI

```
cards-overview
├── view/desktop           blocks/card-list/desktop, confirmação de arquivar
├── view/mobile            blocks/card-list/mobile, confirmação de arquivar
├── blocks/card-list/      desktop (busca + tabela + paginação)        fatia: list
│                          mobile (busca + contador + CardMobileList + mais itens)
├── components/            card-table/, card-search, empty-card-list, load-more-footer
├── hooks/use-cards-overview        base: busca, navegação, arquivar
├── view/{desktop,mobile}/hook      paginação × rolagem infinita
└── commands/              overview, list, types

card-profile
├── view/desktop           blocks/invoice/desktop, blocks/profile-card (com os filtros), confirmações
├── view/mobile            blocks/profile-card, blocks/invoice/mobile, confirmações
├── blocks/profile-card/   guarda "ocultar limites"                    fatia: profile
├── blocks/invoice/        desktop, mobile, types, labels              fatia: invoice
│                          (CycleStatementBlock + StatementSection; desktop exporta o painel de filtros)
├── components/            card-limit-progress, profile-skeleton
├── hooks/                 use-card-profile (base), use-statement-filters, use-statement-infinite
├── view/{desktop,mobile}/hook      paginação × rolagem infinita
└── commands/              profile, types

archived-cards
├── view/{desktop,mobile}  CardMobileList (arquivados), confirmação de restaurar    fatia: list
├── components/empty-archived-cards
├── hooks/use-archived-cards        usado direto pelos dois viewports
└── commands/list

create-card, update-card
└── view/desktop → CardForm; view/mobile → CardWizard; hooks/use-*-modal (useRouteFormModal)

adjust-card-limit, adjust-card-deadlines
└── view/{desktop,mobile} → AdjustFormDialog / AdjustFormDrawer (legado de agreements); hooks/use-*-modal
```

Critério (`DIR-FE-026`): `card-list`, `profile-card` e `invoice` são block pela pergunta 2 (abrem, alternam ou guardam item ativo); `card-table`, `card-limit-progress`, `card-form`, `day-input` e `card-row`, component pela 3; as peças em `D/ui`, pela 4.

### Peças promovidas e comparação entre telas

| Par | Destino | Parâmetros |
| --- | --- | --- |
| lista mobile de `cards-overview` × `archived-cards` | `D/ui/blocks/card-mobile-list` | `actions`, `context`, `empty`, `wrap` |
| gaveta do item nas duas | `D/ui/blocks/card-drawer` | `actions`, `context` |
| formulário de `create-card` × `update-card` | `D/ui/components/card-form` | textos do botão |
| wizard das duas | `D/ui/blocks/card-wizard` | `submitText` |
| campo de dia (form, wizard, ajuste de prazos) | `D/ui/components/day-input` | `placeholder` |
| mensagens de arquivar/restaurar (overview, perfil, arquivados) | `D/ui/messages.ts` | — |

Não viram peça comum: desktop e mobile de arquivados já usam a mesma lista; os hooks de filtro e de rolagem do extrato se parecem com os de `wallet-profile`, mas acessam rota e action (não cabem em `domain/*/ui`) e o cartão preserva o período do ciclo.

### Aplicação e transporte

- `update-card` passa a usar `runInTransaction`: lê limite e regras, `D/core/card-update` decide, grava por `bindCardRepository(tx)`.
- `create-card` segue com escrita aninhada única (conta, contrato, regra e limite) no repositório do cartão: é o agregado do cartão.
- `adjust-card-{limit,deadlines}`: a `factory.ts` chama o use case legado de `agreements` com `scope: "CARD"`. Sem use case próprio até `agreements` migrar.
- `revalidatePath`: `create` → `/cards`; demais → `/cards`, `/cards/[id]` e `/cards/archived`, sem `"layout"`.

### Arestas e consumidores

Entradas novas em `DIR-ARQ-023/new-code-imports-legacy` (**precisam de aprovação**; destino `agreements`, salvo a última):

| Arquivo novo | Importa do legado |
| --- | --- |
| `factory.ts` de `cards-overview`, `card-profile`, `archived-cards`, `update-card`, `adjust-card-limit`, `adjust-card-deadlines` | `agreement-ledger` (vigência de limite e regra); nos dois ajustes, `AgreementFactory` |
| `schemas/`, `components/` e `hooks/` dos dois ajustes | `amount-adjustment` e `effective-from` |
| `view/` dos dois ajustes | `AdjustFormDialog`/`AdjustFormDrawer` |
| `F/card-profile/commands/profile.ts` | `operationHref` (`operations`) |

Saem da allowlist: todas as entradas `modules/cards/**`, as quatro pages de `@modal`/`[id]` e `DIR-TRP-001/page-imports-internals` (`[id]/page.tsx`).

Quem usa o módulo:

| Consumidor | Troca |
| --- | --- |
| `operations`: `operation-options.factory`, `custody-options.service` (+spec) | `makeCardQueries(...)` de `D/infra/instances`; tipos de `D/models` e `Pick` local |
| `installments`: `installment.factory`, `get-installment-form-options` (+spec) | idem |
| `installments/infra/mappers/installment.mapper` | monta a `EntityOption` no próprio mapper (hoje usa `CardMapper.toOption`; legado não importa `domain/*/infra` fora de factory) |

### Dados de outro domínio

| Valor exibido | Domínio dono | Onde é lido | Onde é ligado (factory) | Precisa entrar na consulta do consumidor? |
| --- | --- | --- | --- | --- |
| limite usado e disponível (soma do razão) | `movements` | `domain/movements/infra` | features com `cardQueries` | não: pagina por nome e soma só os ids da página |
| limite vigente, dias de fechamento e vencimento | `agreements` (cálculo); linhas do contrato do próprio cartão | include da query do cartão; cálculo por `ledger` injetado | mesmas features | não: não ordena nem filtra por eles |
| lançamentos da fatura e opções de tipo | `movements` | `makeCardStatementQueries` | `card-profile` | não |
| ciclo (totais, situação, vizinhos) | `cycles` | `cycleQueries` | `card-profile` | não |
| período da fatura nos vínculos | `cycles` | `cyclePeriodFetcher` | `card-profile` | não |
| última atividade | junção na própria leitura | query do cartão (como em `wallets`) | — | não |

### Casos de seed

- `card-fixtures` (novo, perfis `test` e `dev`, datas fixas): ajuste de limite e regra futuros, saldo a favor, usado maior que o limite, arquivado, cartão de outro contexto, nomes para busca e paginação, sem atividade, atividade só estornada.
- `card-edge-cases` (novo, perfil `dev`, usuário próprio, datas relativas ao dia da carga): fatura aberta hoje, vencida sem pagamento, paga em parte, paga, vazia, com mais de 10 lançamentos; cartão arquivado com histórico; cartão com primeiro e último ciclo alcançáveis (`startsAt`/`endsAt` próximos).
- Estado vazio das telas: usuária Eduarda (`other-users`), que já não tem cartão.

### Dívida por etapa

| Etapa | Itens |
| --- | --- |
| 2 | seed da fatura; correções aprovadas das notas |
| 3 | `DIR-FE-017` (regra de uso do limite em `core`) |
| 4 | `DIR-ARQ-006`, `DIR-ARQ-014`, `DIR-ARQ-008` (specs) |
| 5 | `DIR-ARQ-007`, `DIR-FE-001`, `002`, `003`, `008`, `009` |
| 6 | `DIR-FE-004`, `005`, `007`, `010`, `011`, `012`, `014`, `015`, `019`, `020`, `023`, `DIR-UX-011` |

`DIR-FE-020` fecha para o código novo; a dependência de `adjust-*` em `agreements` vira a aresta acima.

### Notas (comportamento atual a corrigir)

1. **Editar o limite com ajuste agendado** (`card-prisma.repository.update`): o delta é calculado sobre o limite de hoje e desloca o valor já agendado. O ajuste de limite recusa esse caso; a edição não. Ver dúvida 3.
2. Rolagem infinita da fatura: recarregar com `?page=3` mostra só a página 3. Some com o hook novo.
3. Falha ao carregar ciclo ou extrato na page é engolida sem log (`DIR-FE-002`).

### Mudanças de comportamento previstas

- `id` inválido ou cartão inexistente vira 404 (hoje, cartão de erro); falha em modal vira `ErrorView`.
- Trocar de ciclo recarrega pela Server Page (hoje, duas actions no cliente), no padrão do extrato da carteira.
- Arquivados: linha com gaveta e restaurar com confirmação (`DEC-016`), no lugar do botão na linha.
- Fatura mobile: o toque no lançamento abre a gaveta (`DIR-UX-011`).

### Dúvidas (com a proposta adotada se aprovado)

1. **Limite e regra vigentes são cálculo de `agreements`, que é legado.** `domain/cards` não pode importar de lá, nem depois que virar `domain/agreements` (`DIR-ARQ-018`). Proposta: `makeCardQueries` recebe `ledger` por injeção (`DIR-ARQ-024`), ligado nas factories, com as arestas acima. Descartadas: copiar o cálculo para `cards` (dois donos) e mover para `lib/` (regra de negócio sem dono).
2. **`DIR-ARQ-014`: a edição mistura nome, limite e prazos.** Proposta: manter um só `update-card` e o mesmo formulário, separando a decisão em `core`; o item fecha como "mantido: separar muda a tela". A alternativa (editar só o nome, limite e prazos apenas pelos ajustes) é mudança de produto.
3. **Bug da nota 1.** Proposta: na etapa 2, recusar a troca de limite quando houver ajuste agendado, com a mesma mensagem do ajuste ("Já existe um ajuste agendado para depois dessa data."). Nome e prazos continuam editáveis.

### Preparação para `operations` (`DEC-023`)

- `operations` usa daqui `listActiveCards`, `listCardOptions` e o tipo `CardSummary`; o ajuste é só de import (factory legada e tipos).
- A escrita do domínio aceita transação de outro por `bindCardRepository(tx)`.
- O assistente não escolhe peça nem regra nova de cartão: nada a registrar em `../../operations/inbox.md` além do ajuste mecânico (`OPS-004`).

## Saldo

- A soma do razão já está em `domain/movements/infra` (`balanceAmountQueries`, `DEC-018`). Na migração, o saldo segue a `DIR-ARQ-024`: `domain/cards/infra` declara `SumByBalance`, expõe `makeCardQueries(sumByBalance)` e a `factory.ts` da feature liga.

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

### Autorrevisão da UI (etapa 6)

- Views só compõem: não há marcação de domínio nem chamada a action nelas; blocks recebem a fatia pronta e não buscam dados. A busca das páginas seguintes da fatura está em `hooks/use-statement-infinite`.
- Entre features: `card-list` e `wallet-list`, `card-search` e `wallet-search`, `load-more-footer` das duas e os hooks `use-statement-filters`/`use-statement-infinite` de `card-profile` e `wallet-profile` são quase iguais. Ficaram separados (feature não importa UI de outra; os hooks acessam rota e action). Candidatos a `components/` e `hooks/` globais quando aparecer o terceiro uso.
- `@modal` (`DIR-FE-005`; `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/{default,intercepting-routes}.md`): `(...)cards/[id]/…` intercepta a partir de `app/` (o grupo `(private)` não é segmento). Sem o slot em `[id]`, `[id]/layout.tsx` e os `default.tsx` de subrota saem; o `@modal/default.tsx` da raiz cobre a carga direta, que cai nas pages `[id]/edit` e `[id]/adjust-*`.

### Desvios do mapa

- `commands/profile` não tem mais a ação `pay-invoice`: nunca foi ligada a nada e ficava sempre oculta.
- "Editar" passa a ficar oculto no perfil de cartão arquivado (a rota já respondia 404).

### Árvore de UI final

```
domain/cards
  ui/         blocks/card-drawer, blocks/card-mobile-list, blocks/card-wizard/index, blocks/card-wizard/steps/basics.step, blocks/card-wizard/steps/cycle.step, blocks/card-wizard/steps/index, blocks/card-wizard/steps/limit.step, blocks/card-wizard/steps/review.step, blocks/card-wizard/types, components/card-form/fields, components/card-form/index, components/card-form/types, components/card-row, components/day-input, messages
features/cards-overview
  view/       desktop/hook, desktop/index, index, mobile/hook, mobile/index, types
  blocks/     card-list/desktop, card-list/mobile, card-list/types
  components/ card-search, card-table/columns, card-table/empty, card-table/index, empty-card-list, load-more-footer
  hooks/      use-cards-overview
  commands/   list, overview, types
features/card-profile
  view/       desktop/hook, desktop/index, index, mobile/hook, mobile/index, types
  blocks/     invoice/desktop, invoice/labels, invoice/mobile, invoice/types, profile-card/index
  components/ card-limit-progress, profile-skeleton
  hooks/      use-card-profile, use-statement-filters, use-statement-infinite
  commands/   profile.spec, profile, types
features/archived-cards
  view/       desktop/index, index, mobile/index, types
  components/ empty-archived-cards
  hooks/      use-archived-cards
  commands/   list
features/create-card
  view/       desktop, index, mobile, types
  hooks/      use-create-card-modal
features/update-card
  view/       desktop, index, mobile, types
  hooks/      use-update-card-modal
features/adjust-card-limit
  view/       desktop, index, mobile, types
  components/ fields
  hooks/      use-adjust-card-limit-modal
features/adjust-card-deadlines
  view/       desktop, index, mobile, types
  components/ fields
  hooks/      use-adjust-card-deadlines-modal
```

`archive-card` e `restore-card` não têm UI: a confirmação é do `confirm-dialog` global com os textos de `domain/cards/ui/messages`.

### Validação (etapa 8, 18/12/2026)

- `typecheck`, `check:rules`, `npm test` (509 legado, 193 Vitest), `test:integration` (67), `build`, `db:seed:reset`, `check:seed` e `check:db`: verdes. `lint`: 101 erros, todos anteriores à migração.
- Telas conferidas em Chrome headless sobre o build de produção, desktop (1280×860) e mobile (390×844): listagem, busca, vazio (Eduarda), gaveta do item, perfil, navegação entre faturas, rolagem infinita, gaveta do lançamento, filtros, arquivados (rota e modal), criar (formulário e wizard), editar, ajustar limite e prazos, arquivar, desarquivar, 404 e carga direta das rotas de modal.
- Corrigido na conferência: o seed `card-edge-cases` não informava a competência dos pagamentos, e cada um quitava a fatura errada.

### Achado fora do escopo

- O cabeçalho mobile de `/cards/archived` e de `/wallets/archived` fica em esqueleto: `components/header/config.ts` não tem essas duas rotas.

### Retrospectiva

- O legado dependia de um cálculo de `agreements` para ler o cartão; a injeção pelas factories (`DIR-ARQ-024`) resolveu sem copiar regra, ao custo de arestas que só saem quando `agreements` migrar.
- Filtros, paginação e ciclo pela Server Page dispensaram duas actions e três hooks de busca no cliente.
- Os hooks de extrato e as peças de busca e rolagem de `card-profile`/`cards-overview` repetem os de carteira: promover no terceiro uso.
- Seed com datas relativas precisa ser conferido na tela: `check:seed` e `check:db` passam com o pagamento na fatura errada.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-006 — Retorno explícito em use cases

- [x] 6 de 7 use cases

### DIR-ARQ-007 — Validação de filtros de listagem com `safeParse` na Server Action

- [x] `get-cards.action`

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-014 — Separação semântica de CQRS (Commands de domínio × Queries × Repository)

- [x] possuem use cases `update-*` genéricos que agrupam alterações distintas; novos comandos devem nascer separados por intenção de domínio (refatoração dos existentes sob demanda) _(item compartilhado com `wallets`, `cards`, `recurrences`, `categories`)_ — **mantido:** separar muda a tela; a decisão da edição foi para `domain/cards/core/card-update`

### DIR-FE-001 — Server Pages consomem Use Case via Factory, não Server Actions

- [x] `@modal/(.)archived/page.tsx`, `@modal/(.)[id]/edit/page.tsx`, `[id]/@modal/(.)adjust-{deadlines,limit}/page.tsx`

### DIR-FE-002 — Tratamento de sessão, falhas de carga e logging em Server Pages

- [x] sem log em `archived/page.tsx`, `@modal/(.)archived/page.tsx`, `[id]/page.tsx`; `notFound()` genérico sem log em `@modal/(.)[id]/edit/page.tsx` e `[id]/@modal/(.)adjust-{deadlines,limit}/page.tsx`

### DIR-FE-003 — Validação de params e searchParams com Zod safeParse em Server Pages

- [x] `page.tsx` usa `.parse()` sem validar `page`/`pageSize`; `[id]/page.tsx` usa `Number()` + `ErrorView` e `from`/`to` sem Zod; 3 modais `[id]` usam `Number(id)` manual

### DIR-FE-004 — Rotas de modal centralizadas na raiz do módulo e fechamento via helper global

- [x] slot `@modal` duplicado em subrota (`cards/[id]/@modal/(.)edit`, `(.)adjust-deadlines`, `(.)adjust-limit`, `default.tsx`); `setTimeout(..., 300)` fora de helper global (`create`, `edit`, `archive`, `restore`)

### DIR-FE-005 — Um default.tsx por slot paralelo declarado na raiz e sem layouts pass-through

- [x] `default.tsx` em subrotas (`@modal/(.)[id]/default.tsx`, `[id]/@modal/default.tsx`); `[id]/layout.tsx` renderiza `{children}{modal}`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [x] `page.tsx` não valida `page`/`pageSize`; `[id]/page.tsx` fixa `page: 1, pageSize: 10`

### DIR-FE-008 — Pipeline único em Server Actions, sem try/catch local

- [x] `get-cards.action.ts` e `get-card-by-id.action.ts` sem `safeParse` e sem retorno explícito

### DIR-FE-009 — Escopo de revalidatePath e invalidação entre módulos

- [x] `"layout"` nas 6 escritas (`create`, `update`, `archive`, `restore`, `adjust-limit`, `adjust-deadlines`)

### DIR-FE-010 — Schemas dedicados por operação e Wizards com useFormContext e sub-schema por step

- [x] `create-card-modal/hook.ts` e `edit-card-modal/hook.ts` compartilham `CardFormSchema`; `.shape.*` em `card-wizard/steps/{basics,limit,cycle}.step.tsx`

### DIR-FE-011 — Preservação do Result Pattern no cliente e consistência de toasts

- [x] omissão de `priority: "high"` em `archived-cards-list/index.tsx`

### DIR-FE-012 — Estados de submitting em forms/wizards e Skeleton em carregamentos assíncronos

- [x] `isSubmitting` como prop opcional em vez de `formState.isSubmitting` em `card-form/index.tsx`

### DIR-FE-014 — Organização de menu-actions por superfície e montagem de contexto em hooks

- [x] `restore` ausente em `menu-actions/list.ts` (e `onRestore` em `types.ts`)

### DIR-FE-015 — Fluxo de arquivar/restaurar por estado local, com confirmação e via revalidatePath

- [x] hooks mortos `archive-card-modal/hook.ts` e `restore-card-modal/hook.ts`; `archived-cards-list/index.tsx` restaura sem confirmação e chama `router.refresh()`

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [x] estado derivado inline (`percentage`/`isHighUsage`) em `card-limit-progress.tsx`

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] `adjust-card-*`, `card-profile/*` ← `agreements` — resta a aresta de `adjust-card-*` com `agreements`, na allowlist até ele migrar

### DIR-FE-023 — Lista mobile com `MobileListRow`, gaveta com `EntityDrawer`/`DrawerHeader` e mapa linha × painel

- [x] listas de arquivados (`archived-*-list/index.tsx`) com `ListItem` e botão de restaurar na própria linha. Restaurar vai para a gaveta, com confirmação (`DEC-016`). _(item compartilhado com `cards`, `wallets`, `recurrences`)_

## Recebido de `cycles`

Movidos na migração de `cycles` (só o cartão usa); migram para `features/` com este módulo: `get-cycle-detail` (use case, spec e action), o make na `card.factory.ts` e `ui/views/cycle-statement/` (hooks e seção de lançamentos). O bloco visual está em `domain/cycles/ui/blocks/cycle-statement`.

- [x] `DIR-FE-007`: paginação sem `safeParse` em `use-cycle-movements-paginated.ts`
- [x] `DIR-FE-008`: validação manual em `get-cycle-detail.action.ts`
- [x] `DIR-FE-019`: nova busca ao abrir com página ou filtros na URL (a página precisa validar e repassar)
- [x] Seed da fatura: aberta na data atual, vencida, parcial, paga, vazia, mais de uma página, cartão arquivado, primeiro e último ciclo (datas relativas ao dia da carga)

## Recebido de `movements`

Movidos na migração de `movements` (só o cartão usa); migram para `features/` com este módulo: `get-card-statement` (use case, spec e interface `card-statement-queries`), `makeGetCardStatementUseCase` na `card.factory.ts`, `get-cycle-movement-entries.action` e o hook `use-movement-entry-filters`. A seção de lançamentos está em `domain/movements/ui/blocks/statement-section`.

- [x] `DIR-FE-007`: filtros sem `safeParse` em `use-movement-entry-filters.ts`
- [x] `DIR-FE-019`: o extrato do cartão busca de novo ao abrir com página ou filtros na URL
- [x] `DIR-UX-011`: a lista mobile do cartão não abre a gaveta do item (passar `itemDrawer` ao `StatementSectionMobile`)
