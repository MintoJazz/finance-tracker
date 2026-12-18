# Migração: `movements`

- **Status:** migrado; falta a conferência visual das telas
- **Ordem:** 3
- **Depende de:** `cycles`; parte de domain de `cards` (ou aresta na allowlist)

## Destino previsto

- `domain/movements/`: `models/`, `infra/` (fetchers `movement-statement`, `link-periods`, `statement-search`; mappers e specs; queries `wallet-statement`, `card-statement`, `balance-amount`; `registries/`), `ui/` (`statement-table`, `statement-list`, `statement-item`, `movement-filter`, `account-links`, `movement-list`, `wallet-movement-search`, skeletons, `themes/`).
- Features: o extrato da carteira entra em `wallet-profile`; o do cartão na tela de cartão; as entradas do ciclo na tela de cartão (ou capacidades, se ganharem regra própria, `DIR-APP-006`).

## Mapa de destino

> Aprovado na etapa 1. `M/` = `modules/movements/`, `D/` = `domain/movements/`.
>
> Revisão na aprovação: o extrato do cartão segue o precedente de `cycles`. A leitura usada só por uma tela ainda legada vai para o módulo consumidor (`modules/cards`), sem feature `card-statement` e sem aresta nova; `DIR-FE-007` e `DIR-FE-019` do lado do cartão passam para `cards.md`. **Onde as tabelas abaixo falam em `card-statement` ou em corrigir o cartão agora, valem as árvores.**

### Árvore atual

```
modules/movements/
├── models/            account-link, entry, movement, movement-entry, movement-list-item, wallet-movement
├── application/
│   ├── interfaces/    balance-amount-queries, balance-lookup-provider, card-statement-queries, wallet-statement-queries
│   └── use-cases/     get-wallet-statement, get-card-statement, get-statement.use-cases.spec
├── infra/
│   ├── factories/     movement.factory
│   ├── fetchers/      movement-statement (+spec), link-periods (+spec), statement-search
│   ├── mappers/       statement-item.helpers, wallet-statement-item, card-statement-item, statement-item.mappers.spec
│   ├── mock/          movement-statement.mock
│   ├── registries/    entry-category.view.spec
│   └── repositories/  wallet-statement-prisma.queries, card-statement-prisma.queries, statement-searches.spec
└── ui/
    ├── index.ts
    ├── actions/       get-wallet-movements, get-cycle-movement-entries
    ├── components/    account-links/{index,inline}, movement-filter/{index,drawer}, movement-list,
    │                  skeletons/{list,table}, statement-item/{actions-drawer,amount,avatar,title},
    │                  statement-list/{index,item}, statement-table/{index,columns}, wallet-movement-search
    ├── hooks/         use-movement-entry-filters, use-wallet-movement-filters, use-wallet-movements-data
    ├── menu-actions/  index, types, entries
    ├── playground/    statement-playground-view
    └── themes/        statement-item, account-link (+spec), movement-direction

domain/movements/infra/          instances.ts, repositories/balance-amount-prisma.queries (+spec)
features/wallet-profile/         factory, use-cases/get-wallet-details, blocks/{profile-card,statement},
                                 components/{filter-button,reversed-toggle,statement-header,profile-skeleton},
                                 hooks/use-wallet-profile, commands/{profile,types}, schemas/, view/
modules/cards/ui/views/          card-profile/, cycle-statement/{desktop,mobile,hooks,types}
app/(private)/playground/statement/page.tsx
```

### Árvore nova

```
types/account-link.types.ts                      NOVO (de models/account-link)
components/search-input.tsx                      NOVO (de wallet-movement-search)

domain/movements/
├── models/        movement-entry.schema, movement-list-item.schema
├── infra/
│   ├── instances.ts                             + movementStatementFetcher, makeWallet/CardStatementQueries(periodFinder)
│   ├── mappers/   statement-item.helpers, wallet-statement-item.mapper, card-statement-item.mapper (+spec)
│   └── repositories/
│       ├── balance-amount-prisma.queries        (fica)
│       ├── movement-statement-prisma.fetcher    (+integration.spec)
│       ├── statement-search, link-periods       (+spec)
│       ├── wallet-statement-prisma.queries      (+integration.spec)
│       ├── card-statement-prisma.queries        (+integration.spec; statement-searches.spec ao lado)
│       └── entry-category-view.integration.spec
└── ui/
    ├── blocks/
    │   ├── statement-section/{desktop,mobile,types}   NOVO (seção comum a carteira e cartão)
    │   ├── statement-item-drawer.tsx
    │   └── movement-filter-drawer.tsx
    ├── components/
    │   ├── account-links/{index,inline}
    │   ├── statement-table/{index,columns}, statement-list/{index,item}
    │   ├── statement-item-{amount,avatar,title}.tsx
    │   ├── movement-filter.tsx, statement-filter-panel.tsx
    │   ├── statement-header, reversed-toggle, filter-button   (de wallet-profile/components)
    │   └── skeletons/{movement-list,movement-table}
    └── themes/    statement-item, account-link (+spec), movement-direction

features/wallet-profile/
├── factory.ts                                   liga as queries do extrato
├── use-cases/     get-wallet-details, list-wallet-statement-entries (+spec)
├── actions/       list-wallet-statement-entries.action
├── schemas/       wallet-profile-search-params, list-wallet-statement-entries
├── view/          desktop/{hook,index}, mobile/{hook,index}
├── blocks/        profile-card/, statement/{desktop,mobile,types}
├── components/    profile-skeleton
├── hooks/         use-wallet-profile, use-statement-filters, use-statement-infinite
└── commands/      profile, statement, types

modules/cards/                                   (migram para features/ com `cards`)
├── application/use-cases/       get-card-statement.use-case (+spec, node:test)        movido
├── infra/factories/card.factory.ts     ganha makeGetCardStatementUseCase
├── ui/actions/                  get-cycle-movement-entries.action                     movido
└── ui/views/cycle-statement/hooks/     + use-movement-entry-filters                   movido

modules/movements/                               APAGADO
app/(private)/playground/statement/              APAGADO
```

Árvore de UI de `wallet-profile` (as views seguem só compondo):

```
view/desktop   → profile-card (com blocks/statement: painel de filtros), blocks/statement/desktop, confirmações
view/mobile    → profile-card, blocks/statement/mobile, confirmações
blocks/statement/desktop → domain StatementSection desktop + StatementFilterPanel (withDateRange)
blocks/statement/mobile  → domain StatementSection mobile (title, withDateRange, itemDrawer)
```

### Features

| Feature | Tipo | Conteúdo |
| --- | --- | --- |
| `wallet-profile` (existe) | tela | ganha `use-cases/list-wallet-statement-entries` e `actions/list-wallet-statement-entries` |

Nenhuma operação com formulário, só de confirmação ou de capacidade.

### Arquivo por arquivo

| Origem (`M/`) | Destino |
| --- | --- |
| `models/account-link.schema.ts` | `types/account-link.types.ts` (usado por `movements` e `cycles`, `DIR-ARQ-021`; padrão de `entity.types.ts`) |
| `models/movement-entry.schema.ts` | `D/models/movement-entry.schema.ts`; paginação passa a compor `lib/schemas/`; o DTO da action do cartão fica aqui até `cards` migrar |
| `models/movement-list-item.schema.ts` | `D/models/movement-list-item.schema.ts`; `MovementStatement` vira schema (`DIR-CORE-001`) |
| `models/wallet-movement.schema.ts` | apagar: os filtros são iguais aos de `movement-entry`; o DTO vai para `features/wallet-profile/schemas/` |
| `models/movement.schema.ts` | apagar: a direção já existe em `movement-entry.schema.ts` |
| `models/entry.schema.ts` | apagar: sem importador |
| `application/interfaces/*` (4) | apagar (`DIR-ARQ-019`): viram `Deps`; `IBalanceAmountQueries` vira tipo local em `modules/cards/infra/repositories/card-prisma.queries.ts` |
| `application/use-cases/get-wallet-statement.use-case.ts` | `features/wallet-profile/use-cases/list-wallet-statement-entries.use-case.ts` |
| `application/use-cases/get-card-statement.use-case.ts` | `modules/cards/application/use-cases/get-card-statement.use-case.ts` |
| `application/use-cases/get-statement.use-cases.spec.ts` | dividido em um spec Vitest por use case |
| `infra/fetchers/movement-statement.fetcher.ts` | `D/infra/repositories/movement-statement-prisma.fetcher.ts` (class field, `DbClient`) |
| `infra/fetchers/statement-search.ts` | `D/infra/repositories/statement-search.ts` |
| `infra/fetchers/link-periods.ts` | `D/infra/repositories/link-periods.ts`; o tipo do localizador de ciclo passa a ser declarado aqui, sem importar `cycles` (`DIR-ARQ-024`) |
| `infra/repositories/{wallet,card}-statement-prisma.queries.ts` | `D/infra/repositories/` |
| `infra/mappers/*` | `D/infra/mappers/` |
| `infra/fetchers/*.spec.ts`, `infra/repositories/statement-searches.spec.ts` | junto do alvo; o do fetcher vira `.integration.spec.ts` com fixtures |
| `infra/registries/entry-category.view.spec.ts` | `D/infra/repositories/entry-category-view.integration.spec.ts` |
| `infra/factories/movement.factory.ts` | apagar: `D/infra/instances.ts` ganha `movementStatementFetcher`, `makeWalletStatementQueries(periodFinder)` e `makeCardStatementQueries(periodFinder)`; as factories das features ligam |
| `infra/mock/movement-statement.mock.ts` | apagar: só o playground usa |
| `ui/playground/statement-playground-view.tsx` e `app/(private)/playground/statement/page.tsx` | apagar (`DIR-ARQ-012`; precedente `DEC-020`) |
| `ui/index.ts` | apagar: consumidores importam o arquivo direto |
| `ui/actions/get-wallet-movements.action.ts` | `features/wallet-profile/actions/list-wallet-statement-entries.action.ts` |
| `ui/actions/get-cycle-movement-entries.action.ts` | `modules/cards/ui/actions/get-cycle-movement-entries.action.ts` |
| `ui/menu-actions/*` | `features/wallet-profile/commands/{statement.ts,types.ts}` |
| `ui/hooks/use-wallet-movement-filters.ts` | `features/wallet-profile/hooks/use-statement-filters.ts` |
| `ui/hooks/use-wallet-movements-data.ts` | dividido: paginação no `view/desktop/hook.ts`, rolagem infinita em `features/wallet-profile/hooks/use-statement-infinite.ts` |
| `ui/hooks/use-movement-entry-filters.ts` | `modules/cards/ui/views/cycle-statement/hooks/` (só o cartão usa; hook com acesso a rota não entra em `domain/*/ui`) |
| `ui/components/statement-table/*`, `statement-list/*`, `statement-item/*-{amount,avatar,title}.tsx` | `D/ui/components/` |
| `ui/components/statement-item/statement-item-actions-drawer.tsx` | `D/ui/blocks/statement-item-drawer.tsx`, com `actions` e `context` por props |
| `ui/components/account-links/*` | `D/ui/components/account-links/` |
| `ui/components/movement-filter/index.tsx` | `D/ui/components/movement-filter.tsx` (sem `date-fns`) |
| `ui/components/movement-filter/drawer.tsx` | `D/ui/blocks/movement-filter-drawer.tsx` (guarda o rascunho) |
| `ui/components/movement-list/index.tsx` | o `Sentinel` entra em `statement-list`; o resto não tem uso |
| `ui/components/skeletons/*` | `D/ui/components/skeletons/` |
| `ui/components/wallet-movement-search.tsx` | `components/search-input.tsx`: é busca genérica, usada também por `recurrences` e `installments` (`DIR-FE-031`); o placeholder passa a vir do chamador |
| `ui/themes/*` | `D/ui/themes/` (spec em Vitest) |

### Árvore de UI

`wallet-profile`, com o que muda:

```
view/{desktop,mobile}/index.tsx   sem mudança de papel: profile-card, extrato, confirmações
view/desktop/hook.ts              base + página vinda da Server Page + setPage/setPageSize
view/mobile/hook.ts               base + use-statement-infinite
blocks/profile-card/              sem mudança
blocks/statement/desktop.tsx      liga a fatia `statement` ao StatementSection e ao StatementFilterPanel
blocks/statement/mobile.tsx       liga a fatia `statement` ao StatementSection
blocks/statement/types.ts         StatementDesktopSlice, StatementMobileSlice (inalteradas no formato)
components/profile-skeleton.tsx   fica
hooks/use-wallet-profile.ts       base: filtros, comandos, confirmações
commands/{profile,statement,types}.ts
```

### Peças promovidas e comparação entre telas

O cartão ainda é legado, mas as peças dele são iguais às de `wallet-profile`.

| Par (carteira × cartão) | Destino | Parâmetros | Pergunta da `DIR-FE-026` |
| --- | --- | --- | --- |
| seção de lançamentos desktop (busca, estornadas, erro, tabela) | `D/ui/blocks/statement-section/desktop.tsx` | `header?`, `actions?` | (4) sobre (2): tem interação própria |
| seção mobile (cabeçalho, busca, filtros, lista, gaveta do item, gaveta de filtros) | `D/ui/blocks/statement-section/mobile.tsx` | `title`, `withDateRange`, `itemDrawer?` | (4) sobre (2): guarda item ativo e gaveta aberta |
| painel de filtros desktop | `D/ui/components/statement-filter-panel.tsx` | `withDateRange` | (3) |
| cabeçalho, botão de estornadas, botão de filtros | `D/ui/components/` (saem de `wallet-profile/components/`) | rótulos | (3) |

Diferenças mantidas: o cartão não filtra por período (o ciclo define) e a lista mobile dele não abre gaveta do item (dívida de `cards`). `CycleStatementBlock*` continua em `domain/cycles/ui` e recebe a seção por `children`, ligada na view legada do cartão.

### Regras puras

Nenhum `D/core/`: a lógica pura que existe (tipo, rótulo, vínculos) trabalha sobre a linha do Prisma e fica em `infra/mappers/`, já com spec. Os mapas de aparência ficam em `ui/themes/`.

### Arestas e consumidores

- Nenhuma aresta nova na allowlist.
- Somem: `features/wallet-profile` → `movements` (factory, schema, blocks, hooks), `domain/cycles` → `movements` (schema e UI).
- `features/*` → `domain/{wallets,space,cycles}/infra/instances` só nas factories.
- Consumidores que trocam de import: `app/(private)/cards/[id]/page.tsx`; `modules/cards` (card-profile, cycle-statement, `card-prisma.queries`); `modules/{recurrences,installments}/ui/components/*-filter/search-bar.tsx`; `features/wallet-profile`; `domain/cycles/{models,ui}`.

### Dados de outro domínio

| Valor exibido | Domínio dono | Onde é lido | Onde é ligado | Precisa entrar na consulta do consumidor? |
| --- | --- | --- | --- | --- |
| período da fatura no vínculo (`period`) | `cycles` | `domain/cycles/infra` (`cyclePeriodFetcher`) | factories de `wallet-profile` e `card.factory` | não: `resolveLinkPeriods` roda depois de paginar, só para os cartões da página |
| nome e aparência das contas ligadas | `wallets`, `cards`, `categories`, compromissos | junção no fetcher de `movements` (exceção de referência, `DIR-ARQ-015`) | — | já está na junção; só identidade |

A checagem de existência usa `walletQueries.findWalletById` e `CardPrismaQueries.findCardById` e não exibe valor. Elas calculam saldo sem uso; o custo é o de hoje.

### Seed

| Módulo | Perfis | Cobre |
| --- | --- | --- |
| `statement-fixtures` (novo) | `test`, `dev` | carteira e cartão próprios com receita, despesa rateada, transferência, quitação de fatura, cessão de parcela, ajuste, lançamento estornado e seu estorno, cobrança recebida com pernas em dois espaços, vínculo para categoria arquivada |
| `statement-edge-cases` (novo) | `dev` | carteira com mais de uma página de lançamentos (paginação e rolagem), descrição longa, cartão com fatura vazia |
| já existentes | — | carteira sem atividade (`wallet-fixtures`), só estornada, arquivada com histórico |

Specs de queries (`D/infra/repositories/*.integration.spec.ts`) usam `statement-fixtures`; o spec do fetcher deixa de depender de `claims`.

### Dívida legada por etapa

| Item | Etapa | Como fecha |
| --- | --- | --- |
| `DIR-ARQ-008` | 2 a 4 | specs de queries, mappers e use cases |
| `DIR-ARQ-012` | 6 | playground e mock apagados |
| `DIR-FE-007` | 5 e 6 | `statement-search-params.schema` com `safeParse`; desktop recebe a página da Server Page |
| `DIR-FE-017` | 6 | `movement-filter` sem `date-fns` |
| `DIR-FE-019` | 5 e 6 | sem refetch no mount, na carteira e no cartão (dúvida 4) |
| `DIR-FE-020` | 4 | a action passa para `features/card-statement/actions/` |

### Decisões da aprovação

1. `DEC-021`: `domain/*/ui` importa `domain/movements/ui/components/account-links`.
2. Extrato do cartão em `modules/cards`, como no precedente de `cycles`.
3. A seção de lançamentos vira peça do domain e é adotada pelas telas de cartão.
4. `DIR-FE-007` e `DIR-FE-019` do cartão passam para `cards.md`.
5. Os filtros do extrato passam do `Movement.direction` para o sinal de `amount`.

### Autorrevisão da etapa 6

- Nada em `@modal` ou `default.tsx` mudou: o módulo não tinha rota de modal.
- As duas views de `wallet-profile` só compõem; os blocks da feature apenas ligam a fatia `statement` às peças do domain, sem buscar dados.
- Estado de interface (item ativo, gaveta de filtros e rascunho) fica em `domain/movements/ui/blocks/`.
- Comparação desktop × mobile: desktop varia por `header?` e `actions?`; mobile por `title`, `filterDrawer`, `withDateRange` e `itemDrawer?`. O cartão não filtra por período nem abre gaveta do item.
- Desktop da carteira: a página vem da Server Page e a navegação (`useTransition`) cobre a espera. Mobile: a primeira página vem da Server Page e só as seguintes são buscadas.
- Mudança visível: os botões de filtro e de estornadas e o erro do extrato no cartão ficam iguais aos da carteira.

### Validação da etapa 8

Árvore final: a "Árvore nova" acima, sem desvios de caminho.

- [x] `typecheck`, `check:rules`, `npm test` (524 legados, 141 Vitest), `test:integration` (59), `build`, `db:seed:reset`, `check:seed`, `check:db`
- [x] `lint`: os mesmos 101 erros de antes da migração, nenhum novo
- [x] Respostas do servidor com os usuários de seed: `/wallets/[id]` desktop (lista, `page=3`, busca sem resultado, estornadas, período inválido) e mobile (primeira página); `/cards/[id]` desktop (fatura com lançamentos e vazia) e mobile (fatura vazia); `/installments` e `/recurrences` abrem
- [x] Correção achada aqui: `from`/`to` que não é data agora é ignorado (antes mostrava erro no extrato)

**Conferência visual pendente** (interações no navegador, desktop e mobile):

- [ ] Carteira: trocar de página e de tamanho; aplicar e limpar filtros e busca (aparece "Atualizando extrato..."); estornadas
- [ ] Carteira mobile (`extratos@teste.com`, "Muitos lançamentos"): rolagem até o fim, gaveta de filtros, gaveta do item
- [ ] Cartão (`fixture-extratos@teste.com`): busca, filtros, estornadas, troca de fatura, gaveta de filtros no mobile
- [ ] Carteira arquivada e erro de carga
- [ ] Busca de parcelamentos e de recorrências

## Saldo

- A soma do razão (`sumByBalance`) já está em `domain/movements/infra` (`balanceAmountQueries`, `DEC-018`). Na migração, o saldo segue a `DIR-ARQ-024`: quem exibe declara o tipo na própria infra e a `factory.ts` da feature liga.

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [ ] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)

### DIR-ARQ-012 — Isolamento de `infra/mock`

- [x] `statement-playground-view.tsx`

### DIR-FE-007 — Filtros na URL e paginação/scroll infinito no servidor

- [x] validação manual de paginação/filtros sem `safeParse` em `use-wallet-movements-data.ts`, `use-movement-entry-filters.ts`, `use-wallet-movement-filters.ts` _(carteira fechada aqui; o hook do cartão passou para `cards.md`)_

### DIR-FE-017 — Formatação via helpers globais e extração de estado derivado

- [x] `date-fns` direto em `movement-filter/index.tsx`

### DIR-FE-019 — Carga inicial sempre via Server Page (sem useEffect de fetch no mount)

- [x] refetch no mount quando há `page > 1` ou filtros na URL em `use-wallet-movements-data.ts`, `use-cycle-movements-paginated.ts` _(carteira fechada aqui; o cartão passou para `cards.md`)_

### DIR-FE-020 — Fronteira entre módulos em ui/ via fachada pública ou composição em app/

- [x] `get-cycle-movement-entries.action.ts` ← `cards` (hook recebido de `cycles`; a action passou para `modules/cards`)

## Notas

- Não tem use case de escrita: é o lado de **leitura** do ledger (extratos). O lado de escrita é `operations`, que fica por último.
- `movement.factory.ts` instancia `WalletPrismaQueries` e `CardPrismaQueries` para resolver balances. No código novo, quem junta essas instâncias é a `factory.ts` de cada feature (`DIR-ARQ-018`), não o domínio de movimentos. Como `cards` ainda não terá migrado, levar junto a parte de domain de `cards` (models e queries) ou registrar a aresta na allowlist.
- `statement-playground-view.tsx` importa mock (`DIR-ARQ-012`): remover ou mover para uma rota de desenvolvimento.
- Ao migrar, remove as arestas temporárias de `wallet-profile` e `domain/cycles`, e promove a seção de lançamentos do extrato de ciclo para `domain/movements/ui`.

## Retrospectiva

Escrita antes da conferência visual, que ainda pode acrescentar itens.

### Arquivos tocados por uma mudança típica

Contagem por leitura do código antes (`9e6d6ad`) e depois, sem specs. São estimativas, não mudanças executadas.

| Mudança | Antes | Depois | Por quê |
| --- | --- | --- | --- |
| Alterar o botão de estornadas ou a busca na seção de lançamentos | 4 (desktop e mobile, na carteira e no cartão) | 2 (`statement-section/{desktop,mobile}`) | a seção é uma peça só do domínio |
| Alterar o que conta como lançamento no saldo | 1 em `movements`, mais `cycles` sem aviso | o mesmo, com comentário nos dois lados e spec de consistência | a duplicação continua, mas não diverge calada |

### "Onde isso mora?"

| Dúvida | Como foi resolvida |
| --- | --- |
| Soma do razão exibida por outros domínios | `domain/movements/infra`, ligada nas factories (`DEC-018`) |
| Extrato do cartão, com a tela ainda legada | leitura em `modules/cards`, sem feature `card-statement` |
| Contrato dos vínculos de conta, usado por `movements` e `cycles` | `types/account-link.types.ts` |
| Desenho dos vínculos usado por `domain/cycles/ui` | exceção para o diretório `account-links` (`DEC-021`) |
| Período da fatura no vínculo, que é dado de `cycles` | tipo declarado em `movements`, ligado na factory (`DIR-ARQ-024`) |
| Busca de texto usada também por recorrências e parcelamentos | `components/search-input.tsx`, sem vocabulário de domínio |
| Hook com acesso à rota usado só pelo cartão | no consumidor, não em `domain/*/ui` |
| Spec que compara duas infras de domínios diferentes | `tests/integration/`, fora das árvores com fronteira |

### Atrito, falta e sobra nas regras

1. **Falta:** `DIR-TEST-001` e `003` só preveem spec ao lado do arquivo; um spec entre domínios não tem lugar escrito. Foi para `tests/integration/`, incluído em `vitest.integration.config.ts`.
2. **Falta:** a definição de "lançamento que conta" também existe no legado (`installments`, `recurrences`, views), e o spec não cobre essas cópias.
3. **Atrito:** `DIR-ARQ-018` (domínios só trocam tipos) contra `DIR-FE-024` (o vínculo tem um desenho só).
4. **Sobra:** nenhuma notada.

### As três exceções (`DEC-019`, `020`, `021`)

Três em dois módulos parece muito, mas não são do mesmo tipo. O piloto `wallets` não exercitou dependência entre domínios; `cycles` e `movements` são os primeiros que exercitam.

| Exceção | Avaliação |
| --- | --- |
| `DEC-019` (agregação lê o razão) | legítima e rara: estado derivado filtrado no banco. Manter como exceção |
| `DEC-020` (peça no domínio antes do segundo uso) | lacuna da regra, não caso raro: peça padrão já era um critério da `DIR-FE-022`. Fechada na `DIR-FE-027` |
| `DEC-021` (UI de vínculo entre domínios) | legítima hoje, mas é a que pode se repetir: qualquer domínio pode ser dono do desenho de uma referência. Com um segundo caso, vira regra |

### Ajustes propostos (nenhum aplicado; aguardam aprovação)

1. `DIR-TEST-001`/`003`: spec de consistência entre domínios mora em `tests/integration/`. **[aplicado]**
2. `DIR-ARQ-018`: no segundo caso como o da `DEC-021`, trocar a exceção por uma regra geral ("o desenho de uma referência é do domínio dono, e `domain/*/ui` pode importá-lo"). **[aplicado sem esperar o segundo caso, `DEC-022`]**
3. Migrações de `installments` e `recurrences`: incluir no spec de consistência (ou eliminar) as cópias da condição de estorno.
