# Banco de Dados: estado derivado

Nível: **como gravar e apurar**. Fatos de negócio em `business/domain.md`.

Ciclos, obrigações, faturas e status calculados a partir de outros registros.

## [DIR-DB-015] Fatiamento de ciclos (_Forward-Projecting Cycle_) a partir de `startsAt`

- **Escopo:** `Agreement`, `CycleRule`
- **Invariante:** Ciclos seguem o padrão _Forward-Projecting Cycle_ com corte truncado em `Agreement.startsAt`: o 1º ciclo inicia estritamente em `startsAt` (sem retroagir), tem `firstClosingDate` no primeiro `closingDay` que satisfaça `closingDate >= startsAt`, vence no `dueDay` vinculado a esse fechamento (`firstDueDate`), e os ciclos subsequentes são contíguos ($\text{startDate}_i = \text{closingDate}_{i-1} + 1\text{ dia}$ até o próximo `closingDate`). **Exceção (`DIR-DOM-043`):** em `CREDIT`, `startsAt` não corta nada (`resolveCycleStart`); antes da primeira `CycleRule` valem os dias dela.
- **Gatilho (WHEN):** Ao apurar ou projetar o primeiro ciclo e os ciclos subsequentes de um `Agreement` conforme a `CycleRule` vigente.
- **Ação obrigatória (THEN):** Iniciar o 1º ciclo em `startsAt`, projetar o primeiro fechamento para o mês seguinte se `startsAt` ultrapassar o `closingDay` do mês corrente, vincular `firstDueDate` a esse fechamento e encadear ciclos contíguos a partir de `closingDate_{i-1} + 1 dia`.
- **Antipadrão (NEVER):** Retroagir a competência do 1º ciclo para antes de `Agreement.startsAt` ou gerar lacunas/sobreposições entre ciclos subsequentes.
- **Verificação:** teste — `domain/cycles/core/cycle-window.engine.spec.ts`, `recurrences/application/services/recurrence-schedule.calculator.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 6, Alinhamento arquitetural (item 4)
- **Implementa:** `DIR-DOM-015`, `DIR-DOM-043`

## [DIR-DB-019] Valor esperado do ciclo via somatório positivo de `AgreementAmountEntry`

- **Escopo:** `AgreementAmountEntry`, `Agreement`, `BalanceType`
- **Invariante:** `AgreementAmountEntry.amount` é registrado sempre como valor absoluto positivo em centavos (com semântica de débito/crédito herdada do `BalanceType` associado), e o valor esperado de um ciclo é o somatório de `AgreementAmountEntry.amount` das entradas com `effectiveAt <= data de referência do ciclo`. Na agregação, o esperado só substitui `total_amount`/`remaining_amount` de um ciclo sem movimentos enquanto `due_date >= hoje`; ciclo vencido sem movimentos tem os dois em zero e status `UNRECORDED`, e as listas de ciclos do perfil de um compromisso o omitem (`includeUnrecorded: false`). No contrato de ciclo único (`frequency = ONCE`), o esperado substitui os dois até haver movimento, também depois do vencimento (`DEC-039`). A parcela mês a mês sem `ACCRUAL` usa a soma na data original dela, sempre (`DEC-045`, `DIR-DB-022`). Recorrência ou pontual sem valor definido não tem linha vigente (ou a soma é zero): a leitura devolve `null` como valor, nunca `0` (`DEC-042`, `DEC-043`).
- **Gatilho (WHEN):** Ao inserir `AgreementAmountEntry` ou calcular o valor esperado de um ciclo de `Agreement`.
- **Ação obrigatória (THEN):** Gravar `amount` como magnitude positiva em centavos e somar todos os registros do `agreementId` até a data de referência do ciclo.
- **Antipadrão (NEVER):** Gravar linha inicial com `amount = 0` para dizer "sem valor"; gravar sinal de débito/crédito em `AgreementAmountEntry.amount` ou considerar apenas a última entrada ignorando o somatório acumulado até a data do ciclo; usar o esperado como valor de ciclo vencido sem movimentos, salvo em `ONCE` e na parcela mês a mês (o planner o recebe em campo separado, nunca em `total_amount` ou `remaining_amount`).
- **Verificação:** check:db + teste — `DIR-DB-019/amount-entry-positive`; soma por data em `domain/agreements/core/agreement-ledger.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 4, Pergunta 10, Alinhamento arquitetural (item 4)
- **Implementa:** `DIR-DOM-018`, `DIR-DOM-042`

## [DIR-DB-040] Obrigação como estado derivado para `PAYABLE`, `RECEIVABLE` e `INSTALLMENT`

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `Movement`, `Entry`
- **Invariante:** Estendendo `DIR-DB-020`, toda obrigação ou direito (`PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`) — recorrente ou pontual — é um estado derivado (sem tabela física de faturas/parcelas/obrigações; views SQL derivadas como `vw_installment_summary` são permitidas), calculado pela agregação de `Movements` cuja `Entry.competanceDate` cai na janela definida pela `CycleRule` do `Agreement` vinculado ao `Balance`. No contrato que é dívida certa e ainda não tem lançamento (`ONCE` e parcela mês a mês), o valor vem do próprio `Agreement` (`DIR-DB-019`).
- **Gatilho (WHEN):** Ao modelar persistência ou consultar obrigações/ciclos de contas `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`.
- **Ação obrigatória (THEN):** Vincular a conta a um `Agreement` com `CycleRule` e derivar o estado financeiro de cada ciclo exclusivamente a partir de `Movements` e `Entry.competanceDate`.
- **Antipadrão (NEVER):** Criar tabela física para armazenar parcelas/faturas/obrigações de `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`, ou manter conta de obrigação sem `Agreement` atrelado.
- **Verificação:** check:db + teste — `DIR-DB-040/commitment-has-agreement`; leitura em `installment-summary.view.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-020`

## [DIR-DB-041] Ancoragem de `competanceDate` em `SETTLEMENT` na janela do ciclo pago

- **Escopo:** `Entry`, `EntryType`, `CycleRule`
- **Invariante:** Em complemento à `DIR-DB-030`, todo lançamento `SETTLEMENT` que liquida um ciclo (inclusive parcelas de `INSTALLMENT` mês a mês, conforme `DIR-DB-022`) registra em `dueDate` a data efetiva do pagamento/recebimento no caixa e mantém `competanceDate` obrigatoriamente dentro da janela `[start_date, end_date]` do ciclo alvo, independentemente de atraso ou adiantamento. O dia é o vencimento trazido para dentro da janela ou, na parcela, a data dela. O `TRANSFER` que baixa um ciclo no cartão tem uma competência só para o ciclo e para a fatura: o dia comum às duas janelas mais próximo desse dia; sem dia em comum, a baixa é recusada. Exceção: contrato `ONCE`, em que a competência segue a fatura, porque todo lançamento pertence ao ciclo único (`DIR-DB-042`).
- **Gatilho (WHEN):** Ao registrar uma `Entry` com `type = SETTLEMENT` para liquidar um ciclo.
- **Ação obrigatória (THEN):** Preencher `dueDate` com a data real da movimentação na carteira e ancorar `competanceDate` dentro da janela de competência do ciclo liquidado para que a soma algébrica do ciclo chegue a zero.
- **Antipadrão (NEVER):** Definir `competanceDate = dueDate` em `SETTLEMENT` pago fora da janela do ciclo alvo (atrasado ou adiantado), deslocando a liquidação para outro ciclo.
- **Verificação:** teste — `domain/cycles/core/plan-cycle-payment.spec.ts` e `tests/integration/pay-cycle.integration.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-024`

## [DIR-DB-042] Ciclo único para contratos `CycleFrequency.ONCE`

- **Escopo:** `Agreement`, `CycleRule`, `CycleFrequency`
- **Invariante:** Em complemento à `DIR-DB-014`, todo `Agreement` com `frequency = ONCE` (obrigações pontuais, como cobranças de rateio ou empréstimos avulsos) gera exatamente 1 ciclo no motor.
- **Gatilho (WHEN):** Ao projetar ou listar ciclos de um `Agreement` com `frequency = ONCE`.
- **Ação obrigatória (THEN):** Limitar a geração de janelas a exatamente 1 ciclo para contratos `ONCE`.
- **Antipadrão (NEVER):** Projetar ciclos subsequentes ou recorrentes para `Agreement` com `frequency = ONCE`.
- **Verificação:** teste — `recurrences/infra/repositories/recurrence-prisma.queries.spec.ts` (exclusão de `ONCE`); falta spec do motor gerando 1 ciclo. Estado: parcial (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-014`

## [DIR-DB-046] Status derivado de ciclo (`PAID` vs. `TRANSFERRED`)

- **Escopo:** `EntryType`, `BalanceType`
- **Invariante:** Quando um ciclo é baixado, seu status derivado é:
  - `PAID`: quando a redução ocorre por liquidação efetiva de caixa (`paid`, via `WALLET` em `SETTLEMENT`, `CLAIM_PAYMENT` ou `CLAIM_RECEIPT`), satisfazendo `total_amount > 0 AND paid_amount >= total_amount`, ou quando o ciclo é `TRANSFERRED` e todo ciclo de destino está com `remaining_amount = 0`;
  - `TRANSFERRED`: quando a baixa ocorre por transferência da obrigação para outra conta ou cobrança (`transferred`, via `TRANSFER` de `INSTALLMENT` para `CREDIT` conforme `DIR-DB-022`/`DIR-DB-026`, ou via `CLAIM_OPENING`), satisfazendo `transferred_amount > 0 AND remaining_amount = 0 AND paid_amount < total_amount`, enquanto a dívida estiver em aberto no destino;
  - `OVERDUE`: além do caso próprio (restante > 0 e vencido), quando o ciclo é `TRANSFERRED` e algum ciclo de destino está `OVERDUE`.
    O ciclo de destino é a janela da conta que recebeu a perna da mesma `Entry`, no mesmo `contextId`, pela competência. Destino sem janela resolvida (sem `Agreement`, ou em outro contexto) mantém `TRANSFERRED`. `paid_amount` e `transferred_amount` nunca mudam por causa do destino.
  - `WAIVED`: em conta `PAYABLE` ou `RECEIVABLE`, quando há movimentos ativos no ciclo e todos são de `ADJUSTMENT` com `amount = 0`. É avaliado logo depois de `UNRECORDED`. Total zero por compensação (`ACCRUAL` mais `ADJUSTMENT` negativo) não é `WAIVED`.

    Para os demais status do ciclo (`PROJECTED`, `OVERDUE`, `PARTIAL`, `PENDING`, `OPEN`, `SETTLED`, `UNRECORDED`) e sua ordem de precedência, ver `domain/cycles/infra/repositories/cycle-status-sql.registry.ts`. O contrato `ONCE` sem movimentos é `PENDING` ou `OVERDUE` pelo vencimento, mesmo com esperado zero (`DEC-043`), nunca `PROJECTED` nem `UNRECORDED` (`DEC-039`). Em `PAYABLE` e `RECEIVABLE`, o ciclo sem movimentos com a janela fechada e vencimento em dia é `PENDING` mesmo com esperado zero (`DEC-042`).
- **Gatilho (WHEN):** Ao derivar o status de um ciclo nas queries, views ou camada de serviço.
- **Ação obrigatória (THEN):** Distinguir baixas em `paid` (`PAID`) de baixas em `transferred` (`TRANSFERRED`), usando a classificação da `DIR-DB-045`, as condições canônicas de `domain/cycles/infra/repositories/cycle-status-sql.registry.ts` e, para o ciclo transferido, `CycleTransferStatusPolicy` (aplicada por `CycleAggregationPrismaFetcher`).
- **Antipadrão (NEVER):** Marcar como `PAID` um ciclo cuja dívida foi transferida e ainda não foi quitada no destino; resolver a situação do destino no mapper ou na tela de um contexto.
- **Verificação:** teste — `domain/cycles/infra/repositories/cycle-prisma.queries.integration.spec.ts`, `domain/cycles/core/cycle-transfer-status.policy.spec.ts`. Estado: parcial (mapa em `.agents/rules/verification.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`), `db.md` (Fora do escopo — Bloco 5)
- **Implementa:** `DIR-DOM-037` (correspondência: Projetado=`PROJECTED`, Pago=`PAID`, Transferido=`TRANSFERRED`, Atrasado=`OVERDUE`, Parcial=`PARTIAL`, Pendente=`PENDING`, Aberto=`OPEN`, Quitado=`SETTLED`, Não registrado=`UNRECORDED`, Dispensado=`WAIVED`), `DIR-DOM-042`

## [DIR-DB-047] Equalização orçamentária via navegação recursiva em `Balance.parentId` no `CLAIM_RECEIPT`

- **Escopo:** `Balance`, `BalanceType`, `EntryType`
- **Invariante:** No processamento de `CLAIM_RECEIPT`, a migração orçamentária bilateral resolve origem e destino subindo a árvore de `Balance.parentId` (conforme `DIR-DB-010` e `DIR-DB-043`): onera a `CATEGORY_D` alcançada a partir de `PAYABLE.parentId` e alivia a `CATEGORY` de origem alcançada a partir de `RECEIVABLE.parentId` (pai imediato no nó raiz; `RECEIVABLE -> PAYABLE -> CATEGORY` em nós intermediários), equalizando automaticamente a categoria de passagem em cascatas.
- **Limitação atual:** `vw_entry_category` sobe apenas 2 níveis (sem `WITH RECURSIVE`), `modules/claims` ainda não existe e `prisma/seed/modules/claims.ts` (Árvore 2) aponta `reliefCategory` direto para o credor raiz — ver `.agents/backlog/decisions.md`.
- **Gatilho (WHEN):** Ao executar ou apurar o impacto orçamentário (DRE) de um `CLAIM_RECEIPT`.
- **Ação obrigatória (THEN):** Resolver as categorias de oneração e alívio navegando recursivamente por `Balance.parentId` até o primeiro ancestral com `balanceType = CATEGORY`.
- **Antipadrão (NEVER):** Exigir movimentos artificiais de soma zero no ledger para equalizar intermediários ou assumir que `RECEIVABLE.parentId` aponta sempre diretamente para `CATEGORY`.
- **Verificação:** revisão — Cobranças sem escrita em produção; virar `check:db` quando houver. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`), `db.md` (Fora do escopo — Bloco 5)
- **Implementa:** `DIR-DOM-031`

## [DIR-DB-049] Leituras de saldo, ciclo e fatura ignoram estornos e estornados

- **Escopo:** `Entry`, `Movement`, views `vw_*`, queries de `cycles`/`cards`/`installments`
- **Invariante:** Toda apuração de ciclo, fatura ou resumo de compromisso considera apenas `Entries` ativas: `reversesEntryId IS NULL` **e** `NOT EXISTS` de `REVERSAL` apontando para a `Entry`.
- **Gatilho (WHEN):** Ao escrever query, view ou mapper que agregue `Movements` por ciclo/fatura, ou ao gravar no razão algo que esses consumidores vão ler.
- **Ação obrigatória (THEN):** Aplicar os dois filtros juntos e conferir que a nova escrita é coerente com eles (o estorno deve tirar o par original+estorno da apuração).
- **Antipadrão (NEVER):** Aplicar só um dos filtros; gravar no razão sem conferir como as views existentes vão enxergar o lançamento.
- **Verificação:** teste — `installment-summary.view.spec.ts`, `wallet-prisma.queries.spec.ts`, `statement-item.mappers.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada (no código)
- **Origem:** Armadilha de `.agents/workflows/connect-mock-to-backend.md` (promovida a regra)
- **Implementa:** `DIR-DOM-027`
