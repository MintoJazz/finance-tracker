# Portas dos donos (`DEC-031`)

Levantamento da fase B (22/12/2026). Para cada capacidade que uma operação usa ou vai usar, o que o domínio dono já oferece nos quatro níveis da `DEC-031`:

1. **Modelo:** schema em `domain/<dono>/models` para o que a operação grava ou escolhe.
2. **Regra:** função pura em `domain/<dono>/core`.
3. **Escrita:** porta única, utilizável numa transação aberta por outro (`bind*Repository(tx)` ou equivalente). "Sequência" quer dizer que a escrita é montada no use case da feature, passo a passo.
4. **Tela:** blocks em `domain/<dono>/ui` para as escolhas e os formulários, só com props, ou se estão presos numa feature.

Legenda: ✅ existe e serve · ⚠️ existe com ressalva · ❌ falta · — não se aplica. Tamanho: **P** (um arquivo e o spec), **M** (dois a quatro arquivos e specs), **G** (regra nova ou decisão pendente).

`space` não está na lista, mas toda operação usa: o acesso é `contextMemberQueries.findSpaceAccess` com `runWithSpaceAccess` (✅, sem lacuna).

## Primeira etapa

Lançamento em carteira e cartão, fatura, classificação de categoria e lançamento no razão.

| Dono | Capacidade | 1. Modelo | 2. Regra | 3. Escrita | 4. Tela | Lacuna (tamanho) |
| --- | --- | --- | --- | --- | --- | --- |
| `wallets` | escolher a carteira como conta | ✅ `WalletSummary` (saldo incluso) | ⚠️ não há regra "a carteira aceita lançamento" (ativa, do tipo certo); hoje o handler só confere contexto e arquivamento | — (não grava; para conferir na transação: `bindWalletRepository(tx).findByIdAndContextId`) | ⚠️ não há seletor em `domain/wallets/ui`; o seletor de conta (`CustodyEntityPicker`) mistura carteira e cartão e mora em `operations` | regra `assertWalletAcceptsEntry` em `core` (P). O seletor de "meio de pagamento" junta dois donos: é passo base da anfitriã sobre `components/entity-picker`, sem lacuna no dono. |
| `cards` | escolher o cartão como conta | ✅ `CardSummary` (limite disponível incluso) | ⚠️ `card-limit` cobre limite; "o cartão aceita compra" (ativo) está em `InstallmentPolicy.validateCard`, no `core` de `installments` | — (conferir na transação: `bindCardRepository(tx).findByIdAndContextId`) | ✅ `cards/ui/references/card-entity-picker.tsx` (só props) | regra de cartão ativo em `cards/core`, reaproveitada por `installments` (P). |
| `cycles` | listar as faturas do cartão e escolher uma | ⚠️ `CycleOption` (contrato antigo, só `operations` usa); o alvo é `CycleListItem` (`OPS-001`) | ⚠️ `cycleRangeAt` (em qual ciclo cai uma data), `CycleHorizonCalculator`, `CycleWindowEngine` existem; a pré-escolha (contém o vencimento → aberta → primeira) mora no componente do seletor | — (escolher a fatura não grava nó: muda a competência do lançamento) | ⚠️ `HorizonNavigator` e `CycleListRow` existem; a linha tem `onSelect`, mas não tem estado de selecionada | projeção da fatura do cartão em `CycleListItem` (como `installment-cycle-item`/`recurrence-cycle-item`, que já existem) e saída de `CycleOption` + mapper (M); regra de pré-escolha em `cycles/core` (P); seleção na linha (P). |
| `movements` | gravar o lançamento no razão | ❌ só modelos de leitura (`movement-entry.schema`: tipos de exibição e filtros) | ❌ `domain/movements` não tem `core` | ❌ `domain/movements/infra` só tem leitura; o lançamento é montado e gravado dentro do handler de `operations` | — | ver "A escrita de um lançamento", abaixo (M). |
| `categories` | escolher ou criar categoria e subcategoria | ✅ `CategoryClassificationBaseSchema`, `refineClassification`, `CategoryDraftSchema` | ✅ `classification-patch`, `resolve-category-selection`, `category-rules` | ✅ `bindCategoryRepository(tx).resolveSubcategoryId`, uma função (cria ou valida categoria e subcategoria), já usada por `create-recurrence` e `create-installment` | ✅ `ui/blocks/category-classification/` | nenhuma no dono. A diferença de comportamento (categoria sem subcategoria) é decisão de produto: ver `design.md`, "Categoria: classificação no passo base" (G, decisão). Sai o handler duplicado (`OPS-007`). |

### A escrita de um lançamento

Hoje `CreateDirectEntryHandler` faz tudo por conta própria: resolve as duas contas, confere contexto e arquivamento, calcula sinais e direção, converte as datas e grava `Entry` + `Movements` com o cliente da transação. Para virar a porta do dono, `movements` precisa de:

1. **Modelo** (`models/`): o lançamento novo (descrição, vencimento e competência como datas civis, valor em centavos, natureza, conta e contrapartida por id). P.
2. **Regra** (`core/`): `buildDirectEntry`, pura: natureza e valor → dois movimentos com sinal (e a direção legada enquanto a coluna existir), competência padrão igual ao vencimento, soma zero (`DIR-DB-024`), datas civis convertidas só na fronteira (`DIR-ARQ-002`; hoje o meio-dia UTC está escrito à mão no handler e no seed). P, com spec.
3. **Escrita** (`infra/repositories/`): `bindMovementRepository(tx).createEntry(contextId, entry)`, que confere que todos os saldos são do contexto e não estão arquivados (`DIR-DB-003`, `DIR-DB-011`) e grava `Entry` e `Movements` numa chamada. P, com spec de integração.
4. **Conferência de tipo:** o tipo de cada saldo é do dono (`wallets`, `cards`, `categories`). O handler de `operations` vira cola: busca a conta pelo dono, aplica a regra dele, resolve a classificação e chama `createEntry`. Isso fecha os itens 1 e 2 de "Comportamento atual que parece estranho" (`architecture.md`), que hoje os specs de caracterização fixam como aceitos; corrigir é mudança de comportamento e precisa de decisão.

Hoje `installments` também grava `Entry` direto no próprio repositório (`buildInstallmentEntries` + `entry.create`). A porta de `movements` pode servir aos dois, mas mudar `installments` fica fora da primeira etapa.

## Segunda etapa

Parcelar, criar recorrência e pagar ciclos de recorrência e de parcelamento.

| Dono | Capacidade | 1. Modelo | 2. Regra | 3. Escrita | 4. Tela | Lacuna (tamanho) |
| --- | --- | --- | --- | --- | --- | --- |
| `installments` | parcelar a compra | ⚠️ `InstallmentFieldsSchema` no domínio; o formulário completo (com a classificação) está em `features/create-installment/schemas` | ✅ `buildInstallmentSchedule`, `installment-split`, `InstallmentPolicy.validateCard` | ⚠️ **sequência** no use case `create-installment`: `findCardById` → `validateCard` → `resolveSubcategoryId` → `installments.create` (que já grava `Balance`, `Agreement` e os `Entry` das parcelas) → `saveSettlementRule` (`agreements`) | ⚠️ casca `installment-wizard/dialog.tsx` no domínio; passos (`main`, `classification`, `mobile`, `review`) e campos (`card-combobox`, `type-picker`, `form-fields`) presos em `features/create-installment` | porta única `createInstallment` no domínio, montada com `categories` e `agreements` (o caso citado na `DEC-031`), usada pela feature e pela intenção, com spec de paridade (M); schema do formulário no domínio (P); passos e campos promovidos para `domain/installments/ui` (M). Parcelar troca o lançamento base (`DIRECT`) pelos lançamentos das parcelas: a intenção substitui o `mainEntry` do plano. |
| `recurrences` | criar recorrência a partir da operação | ✅ `RecurrenceFormBaseSchema`, `NewRecurrence` | ✅ `recurrence-schedule`, `recurrence-status` | ⚠️ **sequência** curta no use case `create-recurrence`: `resolveSubcategoryId` → `recurrences.create` (este já grava `Balance`, `Agreement`, regra e valor inicial numa chamada) | ⚠️ cascas `recurrence-wizard/{dialog,drawer}` e campos (`recurrence-form/*`) no domínio; passos (`basics`, `deadlines`, `main`, `values`, `review`) presos em `features/create-recurrence` | porta única com a classificação (P; pela `DEC-029` a cola de duas chamadas é aceitável, mas a `DEC-031` pede a mesma porta para a feature e a intenção); passos promovidos para `domain/recurrences/ui` (M). |
| `cycles` | pagar ciclos de recorrência e de parcelamento | ✅ `CycleListItem`, `CycleItem` (leitura) | ⚠️ `CycleTransferStatusPolicy`, `resolve-cycle-detail`, `installment-cycle-item`, `recurrence-cycle-item` (situação e leitura); não há regra de pagamento (o que pagar, parcial, excedente) | ❌ não existe escrita de pagamento em `domain/` nem em `features/` (pagamento desligado; só o seed grava `SETTLEMENT`) | ⚠️ `HorizonNavigator` e `CycleListRow` sem seleção múltipla (modo múltiplo do `OPS-001`) | regra de pagamento em `core` (G); lançamento de baixa (`SETTLEMENT`, `CLAIM_PAYMENT`/`CLAIM_RECEIPT`) na porta de `movements` (M, depende da primeira etapa); seleção múltipla (P). |
| `agreements` | regra de baixa ao parcelar no cartão e ao pagar | ✅ `NewSettlementRuleVersion` | ✅ `new-agreement`, `effective-date` | ✅ `bindAgreementRepository(tx).saveSettlementRule` e `findSettlementRule`, uma função cada | — (os blocks `adjust-form`, `amount-fields`, `effective-from-field` servem aos ajustes, não ao pagamento) | baixa automática entre contextos (`OPS-006`, `DEC-024` ponto b) e plano com nós em mais de um espaço (G, decisão pendente). |
| `wallets` | conta de origem do pagamento | como na primeira etapa | | | | nenhuma além da primeira etapa. |
| `cards` | cartão que paga a parcela | como na primeira etapa | | | | nenhuma além da primeira etapa. |
| `movements` | gravar o pagamento no razão | como na primeira etapa, com os tipos de baixa | | | | depende da porta da primeira etapa. |

## Resumo

| | Primeira etapa | Segunda etapa |
| --- | --- | --- |
| Sem lacuna no dono | `categories` (o dono está pronto) | `agreements` no mesmo contexto |
| Lacunas pequenas | regra de carteira e de cartão ativos; pré-escolha e seleção de fatura | porta da recorrência; schema do parcelamento; seleção múltipla de ciclos |
| Lacunas médias | escrita de lançamento em `movements` (modelo, regra, repositório); fatura do cartão como `CycleListItem` | porta única do parcelamento; passos de parcelamento e de recorrência presos nas features |
| Decisões | categoria sem subcategoria; conferir tipo de saldo no servidor | regra de pagamento de ciclos; baixa entre contextos |
