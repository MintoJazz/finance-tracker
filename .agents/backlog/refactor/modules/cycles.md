# Migração: `cycles`

- **Status:** em validação (falta conferir as telas no navegador)
- **Ordem:** 2
- **Depende de:** `wallets` (piloto); `space-access` da fase 0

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

Ao fechar um item, remova a entrada de `scripts/check-rules/allowlist.json`. Arquivo movido leva a entrada junto (muda o caminho, a lista não cresce).

- [x] `DIR-ARQ-002`: datas aceitando `Date` nos contratos (etapa 3); `formatDate` no bloco `cycle-statement` (etapa 6)
- [x] `DIR-ARQ-008`: specs de motor, horizonte, validador, conversão do detalhe e mapper (etapas 2 e 3)
- [x] `DIR-FE-017`: `date-fns` nos seletores de intervalo do `horizon-navigator` (etapa 6)

Passaram para `cards.md`: `DIR-FE-007`, `DIR-FE-008` (detalhe) e `DIR-FE-019`. Para `operations.md`: `DIR-FE-008` (opções de fatura).

## Notas

- `cycles` é só domínio: não ganha nenhuma feature. As etapas 4 e 5 ficam sem trabalho.
- Vem antes de `movements`, que usa `CyclePeriodPrismaFetcher` e `CycleRange`.
- Spec do motor garantindo exatamente 1 ciclo para `ONCE` (`DIR-DB-042`).

## Mapa de destino

> Aprovado na etapa 1.

### Árvore nova

```
domain/cycles/
├── models/          cycle-{primitives,option,item,detail,horizon,list-item}.schema.ts
├── core/            cycle.types, cycle-window.engine(+spec), cycle-engine.registry,
│                    cycle-horizon.calculator(+spec), cycle-transfer-status.policy(+spec),
│                    cycle-detail.validator(+spec), to-cycle-detail(+spec)
├── infra/
│   ├── instances.ts
│   ├── mappers/     cycle-option.mapper(+spec)          sai com o seletor padrão
│   └── repositories/ cycle-prisma.queries(+integration.spec), cycle-aggregation-prisma.fetcher,
│                     cycle-status-sql.registry, cycle-period-prisma.fetcher
└── ui/
    ├── components/  cycle-list/, cycle-table/, skeletons/, cycle-navigator/, cycle-summary/
    ├── blocks/      cycle-item-drawer/, horizon-navigator/, cycle-statement/{desktop,mobile,types}
    └── themes/      cycle-status(+spec)

modules/cards/                                            (movidos; migram com `cards`)
├── application/use-cases/       get-cycle-detail.usecase(+spec)
├── infra/factories/card.factory.ts        ganha makeGetCycleDetailUseCase
├── ui/actions/                  get-cycle-detail.action
└── ui/views/cycle-statement/    hooks (dados) e a seção de lançamentos

modules/operations/                                       (movidos; migram com `operations`)
├── application/use-cases/       get-card-invoice-options.usecase(+spec)
├── infra/factories/operation-options.factory.ts   ganha o make do use case
└── ui/actions/                  get-card-invoice-options.action
```

### Arquivo por arquivo

| Origem (`modules/cycles/`) | Destino |
| --- | --- |
| `models/*.schema.ts` | `domain/cycles/models/`; datas só como string; `horizon` vira schema Zod; `CycleFrequencySchema` novo |
| `application/interfaces/cycle-queries.interface.ts` | apagar; contratos de dados em `core/cycle.types.ts`; cada use case declara o que usa |
| `application/services/` (motor, registro, horizonte, transferência, validador) | `domain/cycles/core/` |
| `application/services/{cycle-summary.policy,paginate}.ts` | apagar (sem consumidor) |
| `application/use-cases/get-cycle-detail.usecase.ts` (+spec) | `modules/cards` |
| `application/use-cases/get-card-invoice-options.usecase.ts` | `modules/operations` |
| `infra/mappers/cycle-detail.mapper.ts` | `core/to-cycle-detail.ts`; `CycleDetailOutput` vai para `cycle.types` |
| `infra/mappers/cycle-option.mapper.ts`, `infra/repositories/*` | `domain/cycles/infra/` |
| `infra/factories/cycle.factory.ts` | apagar; `domain/cycles/infra/instances.ts` e factories legadas de `cards` e `operations` |
| `infra/mock/cycle-detail.mock.ts`, `models/index.ts`, `ui/index.ts` | apagar |
| `ui/components/`, `ui/themes/` | `domain/cycles/ui/` |
| `ui/views/cycle-statement/{desktop,mobile}/index.tsx` | navegador e resumo em `domain/cycles/ui/blocks/cycle-statement/`; seção de lançamentos em `modules/cards` |
| `ui/views/cycle-statement/` (hooks, `index.ts`, tipos de entrada) | `modules/cards`; `index.ts` sem consumidor, apagar |
| `ui/actions/get-cycle-detail.action.ts` | `modules/cards` |
| `ui/actions/get-card-invoice-options.action.ts` | `modules/operations` |
| `ui/playground/` e `app/(private)/playground/cycles/page.tsx` | apagar |

### Bloco `cycle-statement`

Padrão de extrato de um ciclo, para o cartão e outras telas. Só props: detalhe do ciclo, `onNavigate`, rótulos do resumo e a seção de lançamentos como `ReactNode`. Sem estado. A seção de lançamentos fica fora porque `domain/cycles` não importa UI de `movements` (`DIR-ARQ-018`); na migração de `movements` ela sobe para `domain/movements/ui`. Quando a segunda tela precisar do detalhe, o use case vira capacidade (`DIR-APP-006`).

### Consumidores

| Consumidor | O que troca |
| --- | --- |
| `cards` (página e perfil) | factory e mapper; bloco e peças de `domain/cycles/ui` |
| `recurrences` | `models`, `core`, `ui`; factory usa `instances.ts`; a query declara o tipo do fetcher |
| `installments` | `models`, `core`, `ui` |
| `movements` | `movement.factory` usa `instances.ts`; queries usam o tipo de `core` |
| `agreements` | `CycleRuleRecord` de `core` |
| `operations` | `models`, `themes` e os arquivos recebidos |

Arestas de `domain/cycles` na allowlist, até `movements` migrar: `AccountLinkSchema` e `AccountLinks*`.

### Dados de outro domínio (`DIR-ARQ-024`, `DEC-019`)

| Valor | Dono dos registros | Onde é lido | Entra na consulta? |
| --- | --- | --- | --- |
| reconhecido, pago, transferido, restante, total, lançamentos, comprovante, situação | `movements` | `domain/cycles/infra` (agregação) | sim: a situação é filtrada no SQL |
| valor previsto, frequência, vigência, regras, nome e tipo da conta | `agreements` | `domain/cycles/infra` | sim: definem janelas e total |

### Casos de seed

`cycle-fixtures` (novo, perfil `test`): contratos `MONTHLY`, `ONCE` e `WEEKLY`; regra trocada na vigência (ciclo ponte); contrato encerrado; ciclo vazio; estorno; dívida transferida para fatura; conta de outro contexto. Os casos da tela de fatura estão em `cards.md`.

## Árvore final de UI

```
domain/cycles/ui/
├── components/  cycle-list/, cycle-table/, skeletons/, cycle-navigator/, cycle-summary/
├── blocks/      cycle-item-drawer/, horizon-navigator/, cycle-statement/{desktop,mobile,types}
└── themes/      cycle-status(+spec)
modules/cards/ui/views/cycle-statement/   hooks de dados, tipos e seção de lançamentos
```

## Validação (etapa 8)

Feito: `typecheck`, `check:rules`, `npm test`, `test:integration`, `build`, `db:seed:reset`, `check:seed`, `check:db`; `lint` sem erro novo; páginas de cartão, recorrência e parcelamento respondem sem erro (renderização no servidor, com os dados do seed).

Falta: conferir no navegador, em desktop e mobile, o perfil do cartão (navegar entre ciclos, filtros, seletores), o seletor de fatura em operações e os perfis de recorrência e parcelamento (lista, gaveta, intervalo de datas).

### Desvios do mapa

- A página do cartão importa o conversor de `domain/cycles/core`: entrada nova na allowlist (`DIR-TRP-001`), some quando `cards` migrar.
- `check:rules` deixou de exigir spec para `domain/*/core/**/*.types.ts` (só tipos).
- `CycleBalanceTypeSchema` novo, para o núcleo não importar o Prisma.
- Contratos `CycleAggregator` e `CyclePeriodFinder` declarados em quem consome (`recurrences`, `movements`).
- `CALENDAR_LOCALE` em `components/ui/calendar`, para fechar a `DIR-FE-017`.

## Tarefa seguinte: seletor de ciclos padrão

- `domain/cycles/ui/components/cycle-picker/`: escolha única (fatura) ou múltipla (vencimentos) sobre `CycleListItem[]`, com `valueField` (`amount`/`remaining`) e o `HorizonNavigator`. A seleção guarda os ciclos, para a soma valer entre anos.
- A fatura ganha projeção própria para `CycleListItem`; `CycleOption` e o mapper dele saem.
- Entra no catálogo da `DIR-FE-022`.
- Em aberto: "Marcar atrasadas" no ano ou em todos; vigência fora da linha da fatura; "Atrasado" ou "Atrasada".
