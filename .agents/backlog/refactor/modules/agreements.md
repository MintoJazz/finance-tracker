# Migração: `agreements`

- **Status:** etapa 1 concluída (mapa aprovado)
- **Ordem:** 5
- **Depende de:** `space` e `auth` (legados, até o fim)

## Papel do módulo

`agreements` é o **domínio do contrato**: o mecanismo comum que cartões, parcelamentos e recorrências usam para existir no tempo (contrato, versões de prazo e de valor, vigência, e depois a regra de baixa), e que `cycles` lê para gerar janelas e situações. A migração centraliza aqui o que hoje está repetido nesses módulos e tira de `agreements` o que é de um consumidor só.

A divisão de responsabilidades:

- **`agreements`:** o que o contrato determina ao longo do tempo.
- **`cycles`:** o que isso significa em cada janela (derivação de janelas e situação).
- **Cada consumidor** (`cards`, `installments`, `recurrences`): o que dá sentido ao contrato para ele (limite, parcelas, próxima data, mensagens).

O mapa de arquivos é feito na etapa 1. O levantamento abaixo é o ponto de partida.

## O que centralizar em `domain/agreements`

| Mecanismo | Onde está hoje (repetido ou espalhado) | Destino |
| --- | --- | --- |
| Criar o contrato (`Agreement`, primeira `CycleRule` e valor inicial) | `domain/cards/infra/repositories/card-prisma.repository.ts`, `modules/recurrences/infra/mappers/recurrence-write.mapper.ts` (`buildAgreementCreate`), `modules/installments/infra/mappers/installment-write.mapper.ts` (`buildInstallmentAgreementCreate`) | Montagem única em `domain/agreements`; cada consumidor informa só o que muda |
| Gravar uma nova versão de prazos (`CycleRule`) | `agreement-adjustment-prisma.repository.ts` (`upsertCycleRule`) e `installment-prisma.repository.ts` (`adjustDeadlines`) | Gravação única, utilizável dentro de uma transação aberta por outro (`bind*Repository(tx)`) |
| Gravar uma nova versão de valor (`AgreementAmountEntry`) | `agreement-adjustment-prisma.repository.ts` | Gravação única, idem |
| Achar a regra e o valor vigentes numa data | `agreement-ledger.ts` (`resolveEffectiveRule`, `sumEffectiveAmount`, `hasEntriesAfter`), `effective-date.resolver.ts` e um laço em `installment-prisma.repository.ts` (`adjustDeadlines`, para preservar `closingDay`) | `domain/agreements/core`; o laço de `installments` passa a usar a função, com teste antes |
| Validação comum de um ajuste (vigência, datas, valor positivo) | `agreement-adjustment.policy.ts`, misturada com regras de cada consumidor | `domain/agreements/core`, só a parte comum |
| Regra de baixa (`DIR-DB-050`, `DIR-DB-051`) | ainda não existe | Ver "Modelagem a absorver" abaixo |

Atenção no laço de `installments`: com todas as regras no futuro, ele deixa `closingDay` nulo e a função devolve a regra mais antiga. Não foi verificado se o caso acontece.

## O que fica com cada consumidor

- **`cards`:** limite como valor do contrato, dia de fechamento obrigatório, mensagens e motivo padrão do ajuste ("Ajuste de limite").
- **`installments`:** divisão do total em parcelas, reconciliação de valores, plano de troca do dia de vencimento, remoção das regras futuras.
- **`recurrences`:** próxima data (`RecurrenceScheduleCalculator.calculateNextDueDate`, que parece se sobrepor ao motor de ciclos; o comportamento dos dois não foi comparado), tipos aceitos (`PAYABLE`/`RECEIVABLE`), regra específica de ajuste, mensagens e motivo padrão ("Ajuste de valor").
- **`cycles`:** janelas e situação. A regra vigente e a soma de valores também existem no SQL (`installment-prisma.repository.ts`, `cycle-aggregation-prisma.fetcher.ts`), por desempenho. Protegem-se com teste de paridade, não com unificação.

## Remoção do `scope`

Hoje `AdjustAgreementAmountUseCase` e `AdjustAgreementDeadlinesUseCase` recebem `scope: "CARD" | "RECURRENCE"` (`AdjustmentScope`, em `agreement-adjustment.policy.ts`). O `scope` decide os tipos de balance aceitos (`SCOPE_BALANCE_TYPES`), as mensagens de não encontrado e de permissão (`SCOPE_LABELS`), o motivo padrão (`DEFAULT_REASON`) e regras próprias em `assertAdjustable` (dia de fechamento só no cartão, regra de recorrência). Ou seja, `agreements` conhece os consumidores pelo nome. `features/adjust-card-limit` e `features/adjust-card-deadlines` só repassam `scope: "CARD"` ao `AgreementFactory`; as telas legadas de recorrência repassam `"RECURRENCE"`.

Destino:

- `agreements` oferece o mecanismo (vigência, validação comum, gravação) sem saber quem o usa.
- **Um use case por feature de ajuste:** acesso (`runWithSpaceAccess`) → busca da própria entidade pela query do dono (o cartão pela de cartões, a recorrência pela de recorrências, o que já garante o tipo certo) → regras e mensagens próprias → mecanismo de `agreements`.
- Saem `AdjustmentScope`, `SCOPE_BALANCE_TYPES`, `SCOPE_LABELS`, `DEFAULT_REASON` e os ramos por `scope` de `AgreementAdjustmentPolicy`.
- **UI:** o formulário de ajuste (`AdjustFormDialog`/`AdjustFormDrawer`) já recebe o conteúdo por props (título, descrição, título do passo, campos e schema), sem variant. Vai para `domain/agreements/ui/blocks/adjust-form/`, mantendo o conteúdo por props.

## Ordem de adoção

1. **Nesta migração:**
   - `domain/agreements` com os mecanismos da tabela acima;
   - `cards` passa a usá-los: `adjust-card-limit` e `adjust-card-deadlines` ganham use case próprio e deixam de chamar `AgreementFactory`; a criação do contrato em `card-prisma.repository.ts` usa a montagem única;
   - saem da allowlist as arestas deixadas por `cards` para `modules/agreements` (`agreement-ledger`, `AgreementFactory`);
   - a parte própria de recorrência (tipos, mensagens, regra específica) vai para `modules/recurrences`, num use case legado sem `scope`, para as telas atuais continuarem funcionando quando `modules/agreements` for apagado; as telas legadas de recorrência só trocam o import do formulário de ajuste.
2. **Na migração de `recurrences`:** criação do contrato pela montagem única e ajustes como features próprias, sobre o mecanismo de `agreements`.
3. **Na migração de `installments`:** criação do contrato pela montagem única, gravação de prazos pela de `agreements` e o laço de vigência trocado pela função.

## Em aberto para o checkpoint da etapa 1

- **Como os outros domínios usam `agreements`.** Hoje a `DIR-ARQ-018` só deixa um domínio importar tipos de `models/` de outro, então cada função chega por injeção na factory (como `cards` já faz com `types/agreement-ledger.types.ts`). Alternativa: tratar `agreements` como domínio base, que os outros podem importar (`models` e `core`), sem que `agreements` importe nenhum deles, com checagem no `check:rules`.
- **Diretrizes propostas:** peça compartilhada recebe conteúdo por props, nunca um `variant`/`scope`/`kind` que nomeie os consumidores (`DIR-FE-027`); o domínio não recebe parâmetro que nomeie o consumidor para decidir regra, tipo aceito ou mensagem (`backend/core.md`); quando a view só renderiza um block com as props do hook, o `AdaptiveConfig` aponta direto para o block (`DIR-FE-025`/`029`).

## Mapa de destino (etapa 1)

Aprovado no checkpoint. Decisões: `DEC-025` (domínio base), `DEC-026` (composição sem variante) e `DEC-024`, ponto d (tarefa própria depois). Datas: contratos novos em `"YYYY-MM-DD"`; as calculadoras puras aceitam `Date | string` enquanto o legado passar `Date`.

`adjust-card-limit` e `adjust-card-deadlines` são operações com formulário (rota `@modal`); o módulo não tem tela, confirmação nem capacidade própria.

### Árvore antiga
```
modules/agreements/
├── application/
│   ├── interfaces/agreement-adjustment-repository.interface.ts
│   ├── policies/agreement-adjustment.policy.ts          (scope)
│   ├── services/{agreement-ledger, effective-date.resolver}.ts
│   └── use-cases/{adjust-agreement-amount, adjust-agreement-deadlines}   (scope)
├── infra/{factories/agreement.factory, repositories/agreement-adjustment-prisma.repository}
├── models/{amount-adjustment, effective-from}.schema.ts
└── ui/{components/adjust-form, components/effective-from-field, utils/date-string}

features/adjust-card-{limit,deadlines}/   factory repassa scope "CARD" ao AgreementFactory
modules/recurrences/ui/actions/           repassam scope "RECURRENCE"
```

### Árvore nova
```
domain/agreements/
├── models/{agreement, amount-adjustment, effective-from}.schema.ts
├── core/
│   ├── agreement-ledger.ts          vigência de valor e de regra
│   ├── effective-date.ts            "quando começa a valer" (recebe cycleEndOf)
│   ├── effective-from.defaults.ts
│   ├── plan-amount-adjustment.ts    valor válido, sem ajuste posterior, delta
│   ├── plan-deadlines-adjustment.ts dias por frequência (recebe hasClosing)
│   └── new-agreement.ts             montagem única do contrato
├── infra/{repositories/agreement-prisma.repository.ts, instances.ts}
└── ui/
    ├── blocks/adjust-form/{dialog,drawer,types,index}
    └── components/{effective-from-field,amount-fields}.tsx   amount-fields recebe o rótulo

features/adjust-card-limit/
├── factory.ts
├── use-cases/{get-card, adjust-card-limit}.use-case.ts
├── actions/
├── hooks/                           só liga a action ao useRouteFormModal
└── view/{index,types,desktop,mobile}   compõe o block com o conteúdo do cartão
features/adjust-card-deadlines/      mesma forma, mais schemas/ e components/fields.tsx (prazos do cartão)

modules/recurrences/
├── application/use-cases/adjust-recurrence-{amount,deadlines}.use-case.ts   (novos, sem scope)
└── infra/factories/recurrence.factory.ts                                    liga ao domain

lib/civil-date.ts                    recebe toDateString / fromDateString
```

### Arquivo por arquivo
| Antigo (`modules/agreements/`) | Destino |
| --- | --- |
| `application/interfaces/…` | apagar (`DIR-ARQ-019`); vira `models/agreement.schema.ts` e `Deps` |
| `policies/…` | parte comum em `core/plan-*`; mensagens, arquivado, encerrado e motivo padrão no use case de cada consumidor |
| `services/agreement-ledger` | `core/agreement-ledger.ts` |
| `services/effective-date.resolver` | `core/effective-date.ts` |
| `use-cases/adjust-agreement-*` | 2 em `features/adjust-card-*`, 2 em `modules/recurrences`; miolo em `core/plan-*` |
| specs | divididos entre `core/` (Vitest), as features (Vitest) e `recurrences` (`node:test`) |
| `infra/factories/…` | apagar |
| `infra/repositories/…` | `domain/agreements/infra/`; `withTransaction` vira `runInTransaction` |
| `models/*` | `domain/agreements/models/`; `DEFAULT_EFFECTIVE_FROM` para `core/`, `EFFECTIVE_MODE_OPTIONS` para o componente |
| `ui/components/*` | `domain/agreements/ui/`, conteúdo por props como hoje |
| `ui/utils/date-string.ts` | `lib/civil-date.ts` |

### Fluxo de cada use case de ajuste
acesso ao espaço → entidade pela leitura do dono (já garante o tipo) → arquivado/encerrado e mensagens próprias → na transação: contrato, `plan-*`, gravação.
- Cartão: `cardRepository.findByIdAndContextId`; fechamento obrigatório.
- Recorrência: `findByIdAndContextId` do repositório legado (já filtra `PAYABLE`/`RECEIVABLE`); recusa de encerrada pelo `endsAt` do contrato.

### `cards` no domínio novo
- Criação do contrato em `card-prisma.repository.ts` usa `new-agreement`.
- `findAgreementHistory`, `addLimitDelta`, `saveRule` saem dele; `update-card` usa `bindAgreementRepository(tx)` na mesma transação.
- `types/agreement-ledger.types.ts` e a injeção nas factories somem.

### Arestas e outros dados
- **Usa:** só `auth` e `space`.
- **Consumidores (troca de import):** features de cartão; `recurrences` (actions, mapper, schema, form utils, 2 modais); `installments` (factory, write mapper, form utils); `operations` (factory de opções).
- **Allowlist:** saem as arestas de `cards` e as 2 de `DIR-ARQ-008`.
- **Dados de outro domínio:** nenhum exibido; só o fim do ciclo, de `cycles`, injetado.

### Árvore de UI
```
view/desktop.tsx → <AdjustFormDialog> · view/mobile.tsx → <AdjustFormDrawer>
view compõe: estado do hook + conteúdo da tela (título, schema, campos)
hooks/        só dados e comportamento
```
- `adjust-form`: block (estado de wizard). `effective-from-field`: component. Ambos promovidos (cartão e recorrência).
- Comparação: o ajuste de valor usa o mesmo schema (`models/amount-adjustment`, já com o `id` da entrada da action) e o mesmo campo (`amount-fields`) para cartão e recorrência. Prazos diferem de verdade: cartão é mensal com fechamento obrigatório; recorrência depende da frequência, com fechamento opcional.

### Seed, dívida e `operations`
- **Já coberto:** reajuste agendado, encerrado, anual, dia 31, prazos agendados em 2099, cartão arquivado.
- **Falta:** `agreement-edge-cases` (recorrência semanal, arquivada, com agendados em 2099) e fixtures `agreement-fixtures`.
- **Dívida:** `DIR-ARQ-002` na etapa 3; `DIR-ARQ-008` nas etapas 2 a 4. Spec de paridade SQL × `sumEffectiveAmount` na etapa 2.
- **`operations`:** só import; escrita em transação alheia via `bindAgreementRepository(tx)`.

### Desvios e observações

- Os use cases novos em `modules/recurrences` são exceção à `DIR-ARQ-017`: existem até `recurrences` migrar.
- A regra de fechamento por consumidor está em `normalizeDeadlines`; em `assertAdjustable` está a de recorrência encerrada.
- A seção "Modelagem a absorver" sai desta migração e vai para a tarefa própria da regra de baixa.

## Pipeline

- [x] **1. Casos de seed.** Módulo de seed cobrindo os estados que as telas precisam mostrar (vazio, arquivado, casos de borda) e fixtures no perfil `test` para os specs de queries (`DIR-SEED-004`, `DIR-TEST-003`). Mapear aqui também o destino de cada arquivo.
- [x] **2. Rede de segurança.** Specs de caracterização dos use cases de escrita e das queries na forma atual. As asserções sobrevivem à migração; só o `setup()` muda.
- [x] **3. Domain.** `models/`, `core/` (só o que é puro), repositórios e queries com class fields e cliente injetável, `instances.ts`; remover interfaces 1:1 e mappers triviais (`DIR-CORE-*`, `DIR-INFRA-*`, `DIR-ARQ-019`).
- [x] **4. Aplicação.** Use cases em `make*` com `runWithSpaceAccess` e, quando houver, `runInTransaction`; uma `factory.ts` por feature (`DIR-APP-*`); specs em Vitest (`DIR-TEST-*`).
- [x] **5. Transporte.** Actions e Server Pages chamando só a factory da feature (`DIR-TRP-*`, `DIR-FE-002`, `DIR-FE-003`, `DIR-FE-009`).
- [x] **6. UI.** Views, blocks, components, hooks e `commands/` no lugar novo; desktop/mobile com hook base + delta; modais de outras features por rota (`DIR-FE-025` a `031`).
- [x] **7. Fechamento.** Apagar a pasta em `modules/`, remover as entradas do módulo das allowlists, transformar em erro as regras de fronteira para ele e marcar todos os itens de "Dívida legada" abaixo.
- [x] **8. Validação.** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed` e telas conferidas à mão em desktop e mobile com os dados do seed. Atualizar `tracker.md`.

## Registro da execução (etapas 2 a 7)

**Desvios do mapa aprovado**

- Os use cases de ajuste de recorrência são código novo em `modules/recurrences` (exceção à `DIR-ARQ-017`), sem escopo, até `recurrences` migrar. Recebem `runInTransaction` nas dependências, não a UoW do módulo.
- A regra do fechamento por consumidor ficou em `normalizeDeadlines` (`hasClosing`), e não em `assertAdjustable`.
- Cada feature de cartão tem `view/content.ts` com o conteúdo comum às views desktop e mobile.
- O campo de valor virou um só (`amountAdjustFields(label)`), com o estilo que a recorrência usava: no cartão o número deixa de ser seminegrito e passa a 16px no mobile.

**Arestas temporárias:** nenhuma de `agreements`. As calculadoras de `domain/agreements/core` aceitam `Date | string` enquanto `recurrences` e `installments` passarem `Date`.

**Docs do Next (`DIR-FE-005`):** nenhuma rota, `@modal` ou `default.tsx` foi alterada.

**Autorrevisão de UI:** views só compõem; o block `adjust-form` guarda o estado do wizard; os components funcionam por props; os hooks devolvem dados e comportamento; nenhuma peça de `domain/agreements/ui` conhece cartão ou recorrência.

```
domain/agreements/ui/
├── blocks/adjust-form/{dialog,drawer,types,index}
└── components/{effective-from-field,amount-fields}.tsx

features/adjust-card-limit/     hooks/, view/{index,types,content,desktop,mobile}
features/adjust-card-deadlines/ hooks/, components/fields.tsx, schemas/, view/{index,types,content,desktop,mobile}
```

**Validação (18/12/2026):** `typecheck`, `check:rules`, `npm test` (501 legado e 246 Vitest), integração (73), `build`, `check:seed` e `check:db` verdes; `lint` com os mesmos 137 problemas de antes, nenhum novo. Os quatro ajustes (limite e prazos do cartão, valor e prazos da recorrência) foram abertos e gravados em desktop e mobile com o seed, e a data específica pelo calendário no limite do cartão.

**Regra de baixa (`DEC-024`):** fica para tarefa própria; a seção abaixo passa a ser o ponto de partida dela.

## Modelagem a absorver: regra de baixa (`DEC-024`, `DIR-DB-050`, `DIR-DB-051`)

Direção decidida em 18/12/2026: tabela satélite de `Agreement`, destino `Balance`, modo `AUTO`/`MANUAL`, versão imutável por `effectiveFrom`. A regra é intenção; o razão é o fato. Os pontos abertos da `DEC-024` (a a f) precisam de decisão antes da etapa 3, e o ponto d decide se isto entra nesta migração ou vira tarefa própria logo depois.

- [ ] **Decidir os pontos da `DEC-024`**, a começar pelo d (a regra entra nesta migração ou vira tarefa própria logo depois). Os pontos a e f são de `recurrences` e não bloqueiam esta migração.
- [ ] **Etapa 1 (seed).** Cenários: parcelamento em fatura; parcelamento com troca de cartão (parcelas consolidadas no cartão antigo); recorrência com cartão padrão; repasse `MANUAL` e repasse `AUTO`; regra trocada no meio (duas versões com `effectiveFrom` distintos).
- [ ] **Etapa 2 (rede de segurança).** Caracterizar o vínculo atual: criação com N `TRANSFER`, troca de cartão com estorno e novo `TRANSFER` só nas parcelas em aberto (`installment-prisma.repository.ts`, `changeCard`), tipo deduzido da presença de `TRANSFER` (`ChangeInstallmentCardUseCase`), `cardBalanceId` deduzido em `vw_installment_summary`, e a baixa de repasse. Restante e situação não podem mudar (`DIR-DB-045`, `DIR-DB-046`).
- [ ] **Etapa 3 (domain).** Schema e migração Prisma da tabela; modelo e repositório em `domain/agreements`, com a escrita utilizável dentro de uma transação aberta por outro (`bind*Repository(tx)`), porque `installments` e `operations` gravam a regra junto com lançamentos.
- [ ] **Migração de dados.** Uma regra por parcelamento em fatura existente, a partir dos `TRANSFER` vigentes, conforme o ponto c.
- [ ] **Checagens.** `check:db`: todo `TRANSFER` antecipado em aberto aponta para o destino vigente da regra (`DIR-DB-050`). Schema: unicidade de `agreementId` + `effectiveFrom`.
- [ ] **Coordenar com:** `installments` (cartão e tipo lidos da regra; troca de cartão atômica), `recurrences` (cartão padrão), `cycles` (só se o ponto a for "sim") e `operations` (`OPS-006`, congelado por `DEC-023`).
- [ ] **Fechamento.** Revisar `DIR-DB-021`, `-022`, `-027`, `-044` e `-046`; ativar as verificações de `DIR-DB-050` e `DIR-DB-051` em `.agents/rules/verification.md`.

## Dívida legada a fechar

Itens que estavam em `legacy-backend.md` e `legacy-frontend.md`. A migração deixa o módulo conforme, então cada item é fechado em alguma etapa da pipeline. Ao fechar, remova também a entrada correspondente de `scripts/check-rules/allowlist.json`, se houver.

### DIR-ARQ-002 — Separação de datas por natureza (instantes vs. datas civis)

- [x] `startsAt`, `endsAt`, `effectiveAt`, `effectiveFrom` como `Date` (o contrato de `domain/agreements` usa `"YYYY-MM-DD"`; as calculadoras ainda aceitam `Date` para o legado que as chama)

### DIR-ARQ-008 — Cobertura mínima de specs co-localizados (escopo enxuto)

- [x] faltam specs co-localizados (use cases de escrita, serviços puros, mappers com lógica)
