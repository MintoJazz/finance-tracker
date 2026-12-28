# Banco de Dados: semântica dos registros

Nível: **como gravar e apurar**. Fatos de negócio em `business/domain.md`.

Significado de tipos, valores e campos, incluindo a semântica do motor de ciclos.

## [DIR-DB-004] Semântica de `ContextMemberRole`

- **Escopo:** `ContextMember`, `ContextMemberRole`
- **Invariante:** `OWNER` identifica o contexto principal de uma `Party`, `ADMIN` identifica quem gerencia um grupo ou dependente, `MEMBER` identifica membros de um grupo e `DEPENDENT` identifica uma `Party` gerenciada sem login ou com acesso restrito.
- **Gatilho (WHEN):** Ao atribuir ou alterar `ContextMember.role`.
- **Ação obrigatória (THEN):** Atribuir o papel conforme a natureza do vínculo da `Party` com o `FinancialContext`.
- **Antipadrão (NEVER):** Usar `OWNER` para administradores de grupo ou confundir `MEMBER` com `DEPENDENT`.
- **Verificação:** revisão — Semântica de papéis. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 20
- **Implementa:** `DIR-DOM-003`

## [DIR-DB-012] `BalanceType.RESERVE` sem aplicação prática atual

- **Escopo:** `BalanceType`
- **Invariante:** `RESERVE` é reservado para funcionalidade futura de apartar dinheiro real da carteira principal (`?` sem regras operacionais definidas no momento).
- **Gatilho (WHEN):** Ao modelar ou implementar fluxos atuais de contas.
- **Ação obrigatória (THEN):** Manter o valor no enum sem assumir regras operacionais definitivas até especificação futura.
- **Antipadrão (NEVER):** Inventar regras de negócio rígidas para `RESERVE` no estágio atual.
- **Verificação:** revisão — Sem regra operacional definida. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** ? (feature futura)
- **Origem:** Pergunta 1
- **Implementa:** `DIR-DOM-012`

## [DIR-DB-013] Distinção entre `Agreement.endsAt` e `Agreement.isActive`

- **Escopo:** `Agreement`
- **Invariante:** `endsAt` define a data de término planejado do contrato, enquanto `isActive = false` pausa ou encerra antecipadamente a geração de novos ciclos sem alterar o histórico. Cada pausa é um registro próprio do `Agreement`, com primeiro dia e último dia opcional, editável e sem sobreposição dentro do mesmo contrato; é configuração, não razão, e por isso não segue a `DIR-DB-029`. Ciclo sem movimentos cujo `due_date` cai numa pausa não é projetado nem listado como pendência; ciclo com movimentos ativos ignora a pausa. _(Pendente: hoje só existe `isActive`, sem data, e a geração de janelas não o consulta. A tabela de pausas nasce com o planner, e `isActive` passa a ser derivado dela ou sai.)_
- **Gatilho (WHEN):** Ao configurar prazo de um `Agreement` ou pausar/encerrar antecipadamente sua recorrência.
- **Ação obrigatória (THEN):** Usar `endsAt` para término planejado e `isActive = false` para interrupção antecipada de novos ciclos; gravar o período ao pausar, ajustar e reativar.
- **Antipadrão (NEVER):** Sobrescrever ou apagar histórico passado ao definir `isActive = false`, ou confundir término planejado com pausa manual.
- **Verificação:** revisão — Semântica de `endsAt` × `isActive`. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 4
- **Implementa:** `DIR-DOM-013`

## [DIR-DB-014] Combinação de `CycleFrequency` e `Agreement.interval`

- **Escopo:** `Agreement`, `CycleFrequency`
- **Invariante:** `interval` atua como multiplicador de `frequency` (`WEEKLY`, `MONTHLY`, `YEARLY`), e `frequency = ONCE` representa compromisso único sem recorrência com `interval = 1`.
- **Gatilho (WHEN):** Ao criar ou atualizar um `Agreement`.
- **Ação obrigatória (THEN):** Definir `interval = 1` quando `frequency = ONCE` e usar `interval >= 1` como multiplicador nas frequências recorrentes.
- **Antipadrão (NEVER):** Criar `Agreement` com `frequency = ONCE` e `interval != 1` ou tratar `ONCE` como recorrente.
- **Verificação:** check:db — `DIR-DB-014/once-has-interval-1`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 5
- **Implementa:** `DIR-DOM-014`

## [DIR-DB-016] `dueMonth` e `closingMonth` restritos a `YEARLY`

- **Escopo:** `CycleRule`, `Agreement`, `CycleFrequency`
- **Invariante:** `CycleRule.dueMonth` e `CycleRule.closingMonth` só podem ser preenchidos quando o `Agreement` associado tem `frequency = YEARLY`; em frequências menores devem ser `NULL`.
- **Gatilho (WHEN):** Ao criar ou validar uma `CycleRule`.
- **Ação obrigatória (THEN):** Preencher `dueMonth`/`closingMonth` apenas para `Agreement.frequency = YEARLY` e mantê-los `NULL` para `ONCE`, `WEEKLY` e `MONTHLY`.
- **Antipadrão (NEVER):** Preencher `dueMonth` ou `closingMonth` em `CycleRule` de contratos não anuais.
- **Verificação:** check:db — `DIR-DB-016/months-only-yearly`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 7
- **Implementa:** `DIR-DOM-016`

## [DIR-DB-017] Janela de ciclo (`closingDay`) não exclusiva de `CREDIT`

- **Escopo:** `CycleRule`, `Balance`, `BalanceType`
- **Invariante:** `CycleRule.closingDay` (e janela de início/fim do ciclo) pode ser usado tanto em contas `CREDIT` quanto em contas `PAYABLE` e `RECEIVABLE` (`?` não especificado quando `closingDay` é obrigatório em `CREDIT`).
- **Gatilho (WHEN):** Ao criar `CycleRule` para contas `CREDIT`, `PAYABLE` ou `RECEIVABLE`.
- **Ação obrigatória (THEN):** Permitir definição de data de início e fim (`closingDay`) também para `PAYABLE` e `RECEIVABLE`.
- **Antipadrão (NEVER):** Restringir `closingDay` exclusivamente a `BalanceType.CREDIT`.
- **Verificação:** revisão — Regra em aberto (`?` sobre obrigatoriedade em `CREDIT`). Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 8
- **Implementa:** `DIR-DOM-016`

## [DIR-DB-023] Valores monetários em centavos com sinal absoluto

- **Escopo:** `Movement`
- **Invariante:** `Movement.amount` é armazenado como inteiro em centavos já assinado (`+` ou `-`), permitindo apuração de saldo via `SUM(amount)`.
- **Gatilho (WHEN):** Ao persistir qualquer registro em `Movement`.
- **Ação obrigatória (THEN):** Gravar o valor em centavos como inteiro com sinal absoluto.
- **Antipadrão (NEVER):** Armazenar valores monetários em ponto flutuante ou gravar valores sempre positivos dependendo de coluna externa para definir o sinal.
- **Verificação:** schema + check:db — `Movement.amount` é `Int`; sinal coerente via `DIR-DB-025/direction-matches-sign`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 3

## [DIR-DB-025] `Movement.amount` como fonte única da verdade vs. `Movement.direction` legado

- **Escopo:** `Movement`, `MovementDirection`
- **Invariante:** `Movement.amount` assinado é a única fonte da verdade para cálculos de saldo (`SUM(amount)`); enquanto `Movement.direction` persistir no schema (em avaliação para remoção definitiva via migration), deve ser tratada apenas como campo derivado/legado.
- **Gatilho (WHEN):** Ao inserir `Movement` ou apurar saldos enquanto a coluna `direction` ainda existir no schema.
- **Ação obrigatória (THEN):** Calcular saldos exclusivamente via `SUM(Movement.amount)` e preencher `direction` apenas como dado derivado/legado.
- **Implementação:** A definição de lançamento que conta no razão está implementada em `domain/movements/infra` (`sumByBalance`) e em `domain/cycles/infra` (agregação, `DEC-019`); o spec de consistência garante que as duas concordam. Mudou uma, mude a outra.
- **Antipadrão (NEVER):** Usar `Movement.direction` como fonte da verdade para saldo ou para inverter/contradizer o sinal gravado em `amount`.
- **Verificação:** check:db — `DIR-DB-025/direction-matches-sign` (enquanto `direction` existir). Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 3, Pergunta 16, Alinhamento arquitetural (item 6)

## [DIR-DB-026] Escopo de `EntryType.DIRECT` vs `EntryType.TRANSFER`

- **Escopo:** `Entry`, `EntryType`, `Movement`, `BalanceType`
- **Invariante:** `DIRECT` representa lançamentos à vista envolvendo `CATEGORY`, enquanto `TRANSFER` move saldo sem tocar `CATEGORY`, podendo ocorrer entre contas patrimoniais/líquidas (`WALLET`, `RESERVE`) ou entre contas de obrigação/compromisso (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`, `CREDIT` — ver polaridade em `DIR-DB-045`).
- **Gatilho (WHEN):** Ao classificar uma `Entry` como `DIRECT` ou `TRANSFER`.
- **Ação obrigatória (THEN):** Usar `DIRECT` quando houver contrapartida em `CATEGORY` e `TRANSFER` quando a movimentação ocorrer apenas entre contas patrimoniais/líquidas (`WALLET`, `RESERVE`) ou entre contas de obrigação/compromisso (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`, `CREDIT`).
- **Antipadrão (NEVER):** Usar `TRANSFER` envolvendo `BalanceType.CATEGORY`, usar `DIRECT` para transferência pura entre contas, ou tratar `CREDIT` como conta patrimonial líquida impedindo `TRANSFER` a partir de `INSTALLMENT`.
- **Verificação:** revisão — Escolha de `DIRECT` × `TRANSFER` na escrita. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 11
- **Implementa:** `DIR-DOM-025`, `DIR-DOM-040`

## [DIR-DB-027] Distinção entre `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`

- **Escopo:** `Entry`, `EntryType`
- **Invariante:** `SETTLEMENT` liquida obrigações/faturas internas do próprio contexto, enquanto `CLAIM_PAYMENT` (lado do devedor) e `CLAIM_RECEIPT` (lado do credor) liquidam cobranças abertas via `CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao registrar a liquidação de uma obrigação local ou de uma cobrança/rateio.
- **Ação obrigatória (THEN):** Usar `SETTLEMENT` para liquidações locais e `CLAIM_PAYMENT`/`CLAIM_RECEIPT` para liquidações de cobranças originadas por `CLAIM_OPENING`.
- **Antipadrão (NEVER):** Usar `SETTLEMENT` para liquidar cobranças de rateio inter-contextos ou usar `CLAIM_PAYMENT`/`CLAIM_RECEIPT` para faturas locais sem claim.
- **Verificação:** revisão — `SETTLEMENT`/`CLAIM_*` sem escrita em produção. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 12
- **Implementa:** `DIR-DOM-026`, `DIR-DOM-040`

## [DIR-DB-030] Relógio duplo: `dueDate` vs `competanceDate`

- **Escopo:** `Entry`
- **Invariante:** `Entry.dueDate` rege o fluxo de caixa (carteira líquida) e `Entry.competanceDate` rege a obrigação e o enquadramento no ciclo de apuração.
- **Gatilho (WHEN):** Ao gravar datas de uma `Entry` ou agregar faturas/ciclos e fluxo de caixa.
- **Ação obrigatória (THEN):** Usar `dueDate` para caixa e `competanceDate` para competência e janela de ciclos/faturas.
- **Antipadrão (NEVER):** Usar `dueDate` no lugar de `competanceDate` para enquadrar lançamentos em ciclos de competência/faturas.
- **Verificação:** revisão — Uso de `dueDate` × `competanceDate` por fluxo. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-023`

## [DIR-DB-033] Cardinalidade e direção exatas de `FriendshipEdge`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipDirection`
- **Invariante:** Todo `Friendship` deve possuir exatamente 2 registros em `FriendshipEdge` — uma `OUTGOING` e uma `INCOMING` — conectando duas `Parties` distintas (`partyA != partyB`).
- **Gatilho (WHEN):** Ao criar ou modificar registros em `Friendship` e `FriendshipEdge`.
- **Ação obrigatória (THEN):** Criar sempre o par completo (`1 OUTGOING` + `1 INCOMING`) apontando para duas `Parties` diferentes.
- **Antipadrão (NEVER):** Persistir `Friendship` com 0, 1 ou 3+ edges, auto-amizade (`partyA == partyB`), ou duas edges com a mesma `direction`.
- **Verificação:** check:db — `DIR-DB-033/friendship-two-edges` — pulada até BUG-003. Estado: pendente (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (pergunta 1)
- **Implementa:** `DIR-DOM-032`

## [DIR-DB-045] Polaridade e classificação das pernas de um ciclo (`recognized`, `paid`, `transferred` e `remaining`)

- **Escopo:** `Movement`, `Entry`, `EntryType`, `BalanceType`
- **Invariante:** O saldo em aberto de um ciclo (`remaining`) é sempre a soma algébrica de todos os seus `Movements`, independente de `Entry.type`. Para o detalhamento, define-se o sentido normalizado da perna como $m' = \text{amount} \times \text{polaridade}$, com polaridade $-1$ para `PAYABLE`/`CREDIT`/`INSTALLMENT` e $+1$ para `RECEIVABLE`:
  - `recognized`: soma de `DIRECT`, `ACCRUAL` e `ADJUSTMENT`, mais todas as pernas com $m' > 0$ de `CLAIM_OPENING`, `TRANSFER`, `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`.
  - `paid`: soma das pernas com $m' < 0$ de `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`.
  - `transferred`: soma das pernas com $m' < 0$ de `TRANSFER` e `CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao computar o resumo financeiro (`remaining`, `recognized`, `paid`, `transferred`) de qualquer ciclo na aplicação ou em views.
- **Ação obrigatória (THEN):** Calcular `remaining` sem filtro por `EntryType` e classificar cada perna combinando `EntryType` com o sinal de $m'$ conforme a polaridade do `BalanceType`.
- **Antipadrão (NEVER):** Filtrar `EntryType` no cálculo de `remaining` ou classificar pernas de `TRANSFER`/`CLAIM_OPENING` apenas pelo `EntryType` ignorando o sentido ($m' > 0$ vs. $m' < 0$).
- **Verificação:** teste — `tests/integration/installment-cycle-parity.integration.spec.ts`, `domain/cycles/infra/repositories/cycle-prisma.queries.integration.spec.ts`. Estado: parcial (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-036`
