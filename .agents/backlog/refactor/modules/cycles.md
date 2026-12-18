# Migração: `cycles`

- **Status:** concluído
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
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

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

Telas conferidas no navegador pelo usuário: perfil do cartão, seletor de fatura e perfis de recorrência e parcelamento.

### Desvios do mapa

- A página do cartão importa o conversor de `domain/cycles/core`: entrada nova na allowlist (`DIR-TRP-001`), some quando `cards` migrar.
- `check:rules` deixou de exigir spec para `domain/*/core/**/*.types.ts` (só tipos).
- `CycleBalanceTypeSchema` novo, para o núcleo não importar o Prisma.
- Contratos `CycleAggregator` e `CyclePeriodFinder` declarados em quem consome (`recurrences`, `movements`).
- `CALENDAR_LOCALE` em `components/ui/calendar`, para fechar a `DIR-FE-017`.

## Seletor de ciclos: suspenso, movido para `operations`

A tarefa "seletor de ciclos padrão" foi suspensa em 18/12/2026 (`DEC-023`). A seleção de fatura só existe no assistente de operações, então é trabalho do redesenho de `operations`. O plano original, a revisão (a seleção é do assistente; o navegador de anos e a linha de ciclo continuam em `domain/cycles/ui`) e as dúvidas em aberto estão em `.agents/backlog/operations/inbox.md`, item `OPS-001`. Nada de `domain/cycles` muda por causa dele até lá; `CycleOption` e o mapper continuam enquanto o assistente os usar.

## Retrospectiva

### Arquivos tocados por uma mudança típica

Contagem por leitura do código antes (`7053f70`) e depois, sem specs e sem migração do Prisma. São estimativas, não mudanças executadas.

| Mudança | Antes | Depois | Por quê |
| --- | --- | --- | --- |
| Acrescentar uma situação de ciclo | 6 (schema, registro SQL, agregação, tema, contrato de queries, resumo sem consumidor) | 5 (schema, `cycle.types`, registro SQL, agregação, tema) | caíram a interface 1:1 e o código morto |
| Alterar o navegador ou o resumo do extrato de um ciclo | 1 ou 2, dentro de um módulo que também buscava dados | 1 ou 2 em `domain/cycles/ui`, só props | o ganho é o isolamento, não a contagem |

A migração quase não reduziu arquivos tocados. O ganho está em `cycles` não depender mais de quem o usa.

### "Onde isso mora?"

| Dúvida | Como foi resolvida |
| --- | --- |
| Use cases de detalhe e de opções de fatura, com um consumidor cada | no módulo consumidor (`cards`, `operations`); `cycles` ficou só domínio |
| Agregação que lê lançamentos e acordos | `domain/cycles/infra` (`DEC-019`) |
| Contratos das funções de ciclo usadas por outros domínios (`CycleAggregator`, `CyclePeriodFinder`) | declarados em quem consome |
| Peças de extrato, navegador e resumo usadas só pelo cartão | `domain/cycles/ui` (`DEC-020`) |
| Seção de lançamentos dentro do extrato do ciclo | ficou no consumidor, como `children`; subiu para `domain/movements/ui` depois |
| Page do cartão precisando do conversor do detalhe | importa `domain/cycles/core`, com entrada na allowlist |
| Motor de janelas usado pelo legado | legado pode importar `domain/*/core` (`DEC-020`) |

### Atrito, falta e sobra nas regras

1. **Falta:** não havia regra para entrada nova na allowlist; resolvido agora na `DIR-ARQ-023`. A entrada da page do cartão entrou como desvio do mapa, não no checkpoint.
2. **Atrito:** `DIR-FE-027` conta features, e as telas que já usam as peças de ciclo (recorrências, parcelamentos, cartão) ainda são legado.
3. **Sobra:** as etapas 4 e 5 da pipeline ficam vazias em módulo só de domínio. Custo baixo.
4. **Exceções `DEC-019` e `DEC-020`:** a `019` é um caso legítimo: a situação é derivada por `cycles` e filtrada no banco; o preço é a definição de "lançamento que conta" em dois domínios, agora coberta por spec. A `020` apontava para uma lacuna da regra (catálogo de peças padrão × segundo uso), fechada na `DIR-FE-027`. A avaliação das três juntas está em `movements.md`.

### Ajustes propostos (nenhum aplicado; aguardam aprovação)

1. `DIR-FE-027`: dizer se telas legadas contam como "segundo uso". **[aplicado: contam]**
2. `plan.md`: módulo só de domínio marca as etapas 4 e 5 como "não se aplica" já no mapa.
