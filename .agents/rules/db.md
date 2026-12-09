# Diretrizes de Banco de Dados (`FinanceTracker`)

### [DIR-DB-001] Desacoplamento entre `Party` e `Auth`

- **Escopo:** `Party`, `Auth`
- **Invariante:** Toda credencial `Auth` pertence a uma `Party`, mas uma `Party` pode existir sem `Auth` (contrapartes, dependentes e contatos externos).
- **Gatilho (WHEN):** Ao cadastrar uma pessoa/entidade externa ou um usuário autenticável.
- **Ação obrigatória (THEN):** Criar `Auth` apenas para `Party` que realiza login no sistema.
- **Antipadrão (NEVER):** Exigir registro em `Auth` para criar ou referenciar uma `Party`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 1

### [DIR-DB-002] Gestão de dependentes via `ContextMember`

- **Escopo:** `Party`, `ContextMember`, `ContextMemberRole`
- **Invariante:** A gestão de dependentes fica restrita ao nível de permissão no espaço financeiro (`ContextMemberRole.DEPENDENT` sob gestão de um membro `ADMIN`), dispensando amarrações genealógicas ou guardião legal rígido em `Party` (inclusive permitindo que `Party` com `Auth` seja gerenciada em um contexto).
- **Gatilho (WHEN):** Ao modelar ou gerenciar dependentes e usuários monitorados.
- **Ação obrigatória (THEN):** Representar a gestão via `ContextMember` (`ADMIN` e `DEPENDENT`) no `FinancialContext`, sem exigir vínculo rígido em `Party.managedByPartyId`.
- **Antipadrão (NEVER):** Exigir amarração genealógica/guardião legal rígido no cadastro de `Party` ou proibir que uma `Party` com `Auth` seja gerenciada via contexto.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 17, Alinhamento arquitetural (item 2)

### [DIR-DB-003] Isolamento multi-tenant via `FinancialContext`

- **Escopo:** `FinancialContext`, `Balance`, `ContextMember`
- **Invariante:** Todo `Balance` pertence a exatamente um `FinancialContext`, que delimita a fronteira do livro-razão.
- **Gatilho (WHEN):** Ao criar ou associar contas (`Balance`) e membros (`ContextMember`).
- **Ação obrigatória (THEN):** Vincular toda conta e participação de membro a um `FinancialContext` explícito.
- **Antipadrão (NEVER):** Criar `Balance` sem `contextId` ou misturar livros-razão fora da fronteira de `FinancialContext`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 1

### [DIR-DB-004] Semântica de `ContextMemberRole`

- **Escopo:** `ContextMember`, `ContextMemberRole`
- **Invariante:** `OWNER` identifica o contexto principal de uma `Party`, `ADMIN` identifica quem gerencia um grupo ou dependente, `MEMBER` identifica membros de um grupo e `DEPENDENT` identifica uma `Party` gerenciada sem login ou com acesso restrito.
- **Gatilho (WHEN):** Ao atribuir ou alterar `ContextMember.role`.
- **Ação obrigatória (THEN):** Atribuir o papel conforme a natureza do vínculo da `Party` com o `FinancialContext`.
- **Antipadrão (NEVER):** Usar `OWNER` para administradores de grupo ou confundir `MEMBER` com `DEPENDENT`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 20

### [DIR-DB-005] Governança mínima de `FinancialContext` (`OWNER` ou `ADMIN`)

- **Escopo:** `FinancialContext`, `ContextMember`, `ContextMemberRole`, `ContextMemberStatus`
- **Invariante:** Todo `FinancialContext` deve conter obrigatoriamente pelo menos um `ContextMember` ativo (`status = ACTIVE`) com privilégio de gestão (`role` em `OWNER` ou `ADMIN`), acomodando espaços individuais, grupos e espaços de dependentes.
- **Gatilho (WHEN):** Ao criar, atualizar `role`, remover ou alterar `status` de um `ContextMember`.
- **Ação obrigatória (THEN):** Garantir que sempre permaneça ao menos um membro ativo com `role = OWNER` ou `role = ADMIN` no contexto.
- **Antipadrão (NEVER):** Excluir, inativar ou rebaixar o último membro ativo com privilégios de gestão (`OWNER` ou `ADMIN`) de um `FinancialContext`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 21, Alinhamento arquitetural (item 2)

### [DIR-DB-006] Ciclo de vida e datas de `ContextMemberStatus`

- **Escopo:** `ContextMember`, `ContextMemberStatus`
- **Invariante:** `PENDING` exige `joinedAt IS NULL`, `ACTIVE` exige `joinedAt IS NOT NULL` e `REMOVED` exige `removedAt IS NOT NULL` (soft delete).
- **Gatilho (WHEN):** Ao convidar, aceitar ou remover um membro de um `FinancialContext`.
- **Ação obrigatória (THEN):** Criar convite com `status = PENDING` e `joinedAt = NULL`; no aceite atualizar para `ACTIVE` preenchendo `joinedAt`; na saída/remoção atualizar para `REMOVED` preenchendo `removedAt`.
- **Antipadrão (NEVER):** Deletar fisicamente o registro de `ContextMember` na remoção ou marcar `ACTIVE`/`REMOVED` sem preencher a data correspondente.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 22

### [DIR-DB-007] Categorias contábeis modeladas como `Balance`

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** Toda categoria contábil é representada por um registro em `Balance` com `balanceType = CATEGORY`.
- **Gatilho (WHEN):** Ao criar ou consultar categorias orçamentárias/DRE.
- **Ação obrigatória (THEN):** Persistir categorias na tabela `Balance` com `balanceType = CATEGORY`.
- **Antipadrão (NEVER):** Criar tabela separada de categorias fora do plano de contas de `Balance`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 2

### [DIR-DB-008] Lançamentos em categorias restritos a nós folha

- **Escopo:** `Balance`, `BalanceType`, `Movement`
- **Invariante:** Todo `Movement` que aponta para um `Balance` com `balanceType = CATEGORY` deve referenciar uma subcategoria (`parentId IS NOT NULL`).
- **Gatilho (WHEN):** Ao inserir `Movement` em conta do tipo `CATEGORY`.
- **Ação obrigatória (THEN):** Validar que a categoria alvo possui `parentId IS NOT NULL` (categorias raiz atuam apenas como agrupadores).
- **Antipadrão (NEVER):** Registrar `Movement` diretamente em uma categoria raiz (`balanceType = CATEGORY` e `parentId IS NULL`).
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 2

### [DIR-DB-009] Contas patrimoniais sempre como nós raiz

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** `Balance` com `balanceType` em (`WALLET`, `CREDIT`, `RESERVE`) deve sempre ter `parentId IS NULL`.
- **Gatilho (WHEN):** Ao criar ou atualizar `Balance` dos tipos `WALLET`, `CREDIT` ou `RESERVE`.
- **Ação obrigatória (THEN):** Manter `parentId = NULL` para esses tipos de conta.
- **Antipadrão (NEVER):** Aninhar `WALLET`, `CREDIT` ou `RESERVE` como filha de outro `Balance`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 3

### [DIR-DB-010] Herança recursiva de categoria via `parentId`

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** Contas de obrigação, amortização ou repasse (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`) mantêm a hierarquia pura em `Balance.parentId` (sem colunas relacionais adicionais) e herdam sua classificação orçamentária (DRE) do primeiro ancestral na árvore cujo `balanceType = CATEGORY`.
- **Gatilho (WHEN):** Ao criar contas `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT` (inclusive em repasses encadeados) ou ao resolver sua categoria orçamentária.
- **Ação obrigatória (THEN):** Apontar `parentId` para a subcategoria `CATEGORY` ou, em contas de repasse encadeadas, para o pai imediato de repasse, garantindo que a subida recursiva em `parentId` alcance um ancestral `CATEGORY`.
- **Antipadrão (NEVER):** Adicionar novas colunas relacionais de categoria em `Balance` ou criar contas `PAYABLE`/`RECEIVABLE`/`INSTALLMENT` sem ancestral `CATEGORY` na árvore de `parentId`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 2, Bloco 5, Alinhamento arquitetural (item 3)

### [DIR-DB-011] Soft delete de `Balance` via `removedAt`

- **Escopo:** `Balance`, `Movement`
- **Invariante:** Um `Balance` com `removedAt IS NOT NULL` não pode receber novos `Movements` e não deve ser excluído fisicamente, preservando histórico e filhos (`onDelete: Restrict`).
- **Gatilho (WHEN):** Ao remover um `Balance` ou ao criar um novo `Movement`.
- **Ação obrigatória (THEN):** Preencher `removedAt` na remoção e rejeitar criação de novos `Movements` em `Balance` com `removedAt IS NOT NULL`.
- **Antipadrão (NEVER):** Executar `DELETE` físico em `Balance` com histórico ou aceitar novos `Movements` em conta já marcada com `removedAt`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 2

### [DIR-DB-012] `BalanceType.RESERVE` sem aplicação prática atual

- **Escopo:** `BalanceType`
- **Invariante:** `RESERVE` é reservado para funcionalidade futura de apartar dinheiro real da carteira principal (`?` sem regras operacionais definidas no momento).
- **Gatilho (WHEN):** Ao modelar ou implementar fluxos atuais de contas.
- **Ação obrigatória (THEN):** Manter o valor no enum sem assumir regras operacionais definitivas até especificação futura.
- **Antipadrão (NEVER):** Inventar regras de negócio rígidas para `RESERVE` no estágio atual.
- **Verificação:** ? (preencho depois)
- **Status:** ? (feature futura)
- **Origem:** Pergunta 1

### [DIR-DB-013] Distinção entre `Agreement.endsAt` e `Agreement.isActive`

- **Escopo:** `Agreement`
- **Invariante:** `endsAt` define a data de término planejado do contrato, enquanto `isActive = false` pausa ou encerra antecipadamente a geração de novos ciclos sem alterar o histórico.
- **Gatilho (WHEN):** Ao configurar prazo de um `Agreement` ou pausar/encerrar antecipadamente sua recorrência.
- **Ação obrigatória (THEN):** Usar `endsAt` para término planejado e `isActive = false` para interrupção antecipada de novos ciclos.
- **Antipadrão (NEVER):** Sobrescrever ou apagar histórico passado ao definir `isActive = false`, ou confundir término planejado com pausa manual.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 4

### [DIR-DB-014] Combinação de `CycleFrequency` e `Agreement.interval`

- **Escopo:** `Agreement`, `CycleFrequency`
- **Invariante:** `interval` atua como multiplicador de `frequency` (`WEEKLY`, `MONTHLY`, `YEARLY`), e `frequency = ONCE` representa compromisso único sem recorrência com `interval = 1`.
- **Gatilho (WHEN):** Ao criar ou atualizar um `Agreement`.
- **Ação obrigatória (THEN):** Definir `interval = 1` quando `frequency = ONCE` e usar `interval >= 1` como multiplicador nas frequências recorrentes.
- **Antipadrão (NEVER):** Criar `Agreement` com `frequency = ONCE` e `interval != 1` ou tratar `ONCE` como recorrente.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 5

### [DIR-DB-015] Fatiamento de ciclos (_Forward-Projecting Cycle_) a partir de `startsAt`

- **Escopo:** `Agreement`, `CycleRule`
- **Invariante:** Ciclos seguem o padrão _Forward-Projecting Cycle_ com corte truncado em `Agreement.startsAt`: o 1º ciclo inicia estritamente em `startsAt` (sem retroagir), tem `firstClosingDate` no primeiro `closingDay` que satisfaça `closingDate >= startsAt`, vence no `dueDay` vinculado a esse fechamento (`firstDueDate`), e os ciclos subsequentes são contíguos ($\text{startDate}_i = \text{closingDate}_{i-1} + 1\text{ dia}$ até o próximo `closingDate`).
- **Gatilho (WHEN):** Ao apurar ou projetar o primeiro ciclo e os ciclos subsequentes de um `Agreement` conforme a `CycleRule` vigente.
- **Ação obrigatória (THEN):** Iniciar o 1º ciclo em `startsAt`, projetar o primeiro fechamento para o mês seguinte se `startsAt` ultrapassar o `closingDay` do mês corrente, vincular `firstDueDate` a esse fechamento e encadear ciclos contíguos a partir de `closingDate_{i-1} + 1 dia`.
- **Antipadrão (NEVER):** Retroagir a competência do 1º ciclo para antes de `Agreement.startsAt` ou gerar lacunas/sobreposições entre ciclos subsequentes.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 6, Alinhamento arquitetural (item 4)

### [DIR-DB-016] `dueMonth` e `closingMonth` restritos a `YEARLY`

- **Escopo:** `CycleRule`, `Agreement`, `CycleFrequency`
- **Invariante:** `CycleRule.dueMonth` e `CycleRule.closingMonth` só podem ser preenchidos quando o `Agreement` associado tem `frequency = YEARLY`; em frequências menores devem ser `NULL`.
- **Gatilho (WHEN):** Ao criar ou validar uma `CycleRule`.
- **Ação obrigatória (THEN):** Preencher `dueMonth`/`closingMonth` apenas para `Agreement.frequency = YEARLY` e mantê-los `NULL` para `ONCE`, `WEEKLY` e `MONTHLY`.
- **Antipadrão (NEVER):** Preencher `dueMonth` ou `closingMonth` em `CycleRule` de contratos não anuais.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 7

### [DIR-DB-017] Janela de ciclo (`closingDay`) não exclusiva de `CREDIT`

- **Escopo:** `CycleRule`, `Balance`, `BalanceType`
- **Invariante:** `CycleRule.closingDay` (e janela de início/fim do ciclo) pode ser usado tanto em contas `CREDIT` quanto em contas `PAYABLE` e `RECEIVABLE` (`?` não especificado quando `closingDay` é obrigatório em `CREDIT`).
- **Gatilho (WHEN):** Ao criar `CycleRule` para contas `CREDIT`, `PAYABLE` ou `RECEIVABLE`.
- **Ação obrigatória (THEN):** Permitir definição de data de início e fim (`closingDay`) também para `PAYABLE` e `RECEIVABLE`.
- **Antipadrão (NEVER):** Restringir `closingDay` exclusivamente a `BalanceType.CREDIT`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 8

### [DIR-DB-018] Versionamento imutável de `CycleRule` via `effectiveFrom`

- **Escopo:** `CycleRule`
- **Invariante:** Alterações de dia de vencimento ou fechamento devem gerar uma nova `CycleRule` com `effectiveFrom` correspondente, preservando as regras anteriores para não reescrever ciclos/faturas passados.
- **Gatilho (WHEN):** Ao alterar datas de vencimento ou fechamento de um `Agreement`.
- **Ação obrigatória (THEN):** Inserir novo registro em `CycleRule` com `effectiveFrom` distinto (respeitando `@@unique([agreementId, effectiveFrom])`).
- **Antipadrão (NEVER):** Sobrescrever `dueDay`, `dueMonth`, `closingDay` ou `closingMonth` de uma `CycleRule` histórica já vigente em ciclos passados.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 9

### [DIR-DB-019] Valor esperado do ciclo via somatório positivo de `AgreementAmountEntry`

- **Escopo:** `AgreementAmountEntry`, `Agreement`, `BalanceType`
- **Invariante:** `AgreementAmountEntry.amount` é registrado sempre como valor absoluto positivo em centavos (com semântica de débito/crédito herdada do `BalanceType` associado), e o valor esperado de um ciclo é o somatório de `AgreementAmountEntry.amount` das entradas com `effectiveAt <= data de referência do ciclo`.
- **Gatilho (WHEN):** Ao inserir `AgreementAmountEntry` ou calcular o valor esperado de um ciclo de `Agreement`.
- **Ação obrigatória (THEN):** Gravar `amount` como magnitude positiva em centavos e somar todos os registros do `agreementId` até a data de referência do ciclo.
- **Antipadrão (NEVER):** Gravar sinal de débito/crédito em `AgreementAmountEntry.amount` ou considerar apenas a última entrada ignorando o somatório acumulado até a data do ciclo.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 4, Pergunta 10, Alinhamento arquitetural (item 4)

### [DIR-DB-020] Faturas derivadas sem tabela física

- **Escopo:** `Movement`, `Entry`, `CycleRule`
- **Invariante:** O banco não possui tabela física de faturas; toda fatura é derivada dinamicamente agregando `Movements` filtrados por `competanceDate` dentro da janela definida pelas `CycleRules`.
- **Gatilho (WHEN):** Ao modelar persistência ou consultas de faturas de cartão.
- **Ação obrigatória (THEN):** Computar faturas a partir de `Movements`, `Entry.competanceDate` e `CycleRule`.
- **Antipadrão (NEVER):** Criar tabela física rígida para armazenar linhas/totais de fatura.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 4

### [DIR-DB-021] Estrutura de despesas futuras e parcelamento mês a mês

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `AgreementAmountEntry`
- **Invariante:** Despesas futuras e parcelamentos mês a mês (boletos/carnês) utilizam `Balance` do tipo `PAYABLE`/`RECEIVABLE` com `Agreement`, `CycleRule` e `AgreementAmountEntry`, diferenciando-se pelo parcelamento mês a mês possuir `endsAt` definido e liquidação direta na `WALLET`.
- **Gatilho (WHEN):** Ao registrar uma despesa futura recorrente ou um parcelamento mês a mês fora do cartão.
- **Ação obrigatória (THEN):** Criar `Balance` (`PAYABLE`/`RECEIVABLE`) associado a `Agreement`, `CycleRule` e `AgreementAmountEntry`, preenchendo `endsAt` quando houver prazo definido.
- **Antipadrão (NEVER):** Modelar parcelamento mês a mês (boleto/carnê) como `INSTALLMENT` liquidado em `CREDIT`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 4

### [DIR-DB-022] Estrutura de parcelamento em fatura de cartão

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `Entry`, `EntryType`
- **Invariante:** Parcelamentos em fatura de cartão geram um `Balance` do tipo `INSTALLMENT` (filho de subcategoria `CATEGORY`), um `Agreement` mensal com `CycleRule`, $N$ `Entries` de `ACCRUAL` e `SETTLEMENT` de cada parcela na conta `CREDIT`.
- **Gatilho (WHEN):** Ao registrar compra parcelada em cartão de crédito.
- **Ação obrigatória (THEN):** Criar `Balance` `INSTALLMENT`, `Agreement` mensal com `CycleRule`, as $N$ entradas `ACCRUAL` e os respectivos `SETTLEMENT` na conta `CREDIT`.
- **Antipadrão (NEVER):** Liquidar parcelas de cartão diretamente na `WALLET` ou omitir o `Balance` `INSTALLMENT`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 4

### [DIR-DB-023] Valores monetários em centavos com sinal absoluto

- **Escopo:** `Movement`
- **Invariante:** `Movement.amount` é armazenado como inteiro em centavos já assinado (`+` ou `-`), permitindo apuração de saldo via `SUM(amount)`.
- **Gatilho (WHEN):** Ao persistir qualquer registro em `Movement`.
- **Ação obrigatória (THEN):** Gravar o valor em centavos como inteiro com sinal absoluto.
- **Antipadrão (NEVER):** Armazenar valores monetários em ponto flutuante ou gravar valores sempre positivos dependendo de coluna externa para definir o sinal.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 3

### [DIR-DB-024] Invariante de circulação (soma zero para `type != ADJUSTMENT`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Para toda `Entry` com `type != ADJUSTMENT` (`DIRECT`, `TRANSFER`, `ACCRUAL`, `SETTLEMENT`, `CLAIM_*`, `REVERSAL`), deve haver obrigatoriamente $n \ge 2$ `Movements` e soma algébrica igual a zero ($\sum \text{Movement.amount} = 0$).
- **Gatilho (WHEN):** Ao criar uma `Entry` com `type != ADJUSTMENT` e seus `Movements`.
- **Ação obrigatória (THEN):** Garantir ao menos 2 `Movements` vinculados ao `entryId` cuja soma de `amount` seja exatamente `0`.
- **Antipadrão (NEVER):** Persistir `Entry` de circulação (`type != ADJUSTMENT`) com menos de 2 `Movements` ou desbalanceada ($\sum \text{amount} \neq 0$).
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 3, Alinhamento arquitetural (item 1)

### [DIR-DB-025] `Movement.amount` como fonte única da verdade vs. `Movement.direction` legado

- **Escopo:** `Movement`, `MovementDirection`
- **Invariante:** `Movement.amount` assinado é a única fonte da verdade para cálculos de saldo (`SUM(amount)`); enquanto `Movement.direction` persistir no schema (em avaliação para remoção definitiva via migration), deve ser tratada apenas como campo derivado/legado.
- **Gatilho (WHEN):** Ao inserir `Movement` ou apurar saldos enquanto a coluna `direction` ainda existir no schema.
- **Ação obrigatória (THEN):** Calcular saldos exclusivamente via `SUM(Movement.amount)` e preencher `direction` apenas como dado derivado/legado.
- **Antipadrão (NEVER):** Usar `Movement.direction` como fonte da verdade para saldo ou para inverter/contradizer o sinal gravado em `amount`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 3, Pergunta 16, Alinhamento arquitetural (item 6)

### [DIR-DB-026] Escopo de `EntryType.DIRECT` vs `EntryType.TRANSFER`

- **Escopo:** `Entry`, `EntryType`, `Movement`, `BalanceType`
- **Invariante:** `DIRECT` representa lançamentos à vista envolvendo `CATEGORY`, enquanto `TRANSFER` move saldo sem tocar `CATEGORY`, podendo ocorrer entre contas patrimoniais (`WALLET`, `RESERVE`, `CREDIT`) ou entre duas contas de compromisso/dívida (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`).
- **Gatilho (WHEN):** Ao classificar uma `Entry` como `DIRECT` ou `TRANSFER`.
- **Ação obrigatória (THEN):** Usar `DIRECT` quando houver contrapartida em `CATEGORY` e `TRANSFER` quando a movimentação ocorrer apenas entre contas patrimoniais ou entre contas `PAYABLE`/`RECEIVABLE`/`INSTALLMENT`.
- **Antipadrão (NEVER):** Usar `TRANSFER` envolvendo `BalanceType.CATEGORY` ou usar `DIRECT` para transferência pura entre carteiras/compromissos.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 11

### [DIR-DB-027] Distinção entre `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`

- **Escopo:** `Entry`, `EntryType`
- **Invariante:** `SETTLEMENT` liquida obrigações/faturas internas do próprio contexto, enquanto `CLAIM_PAYMENT` (lado do devedor) e `CLAIM_RECEIPT` (lado do credor) liquidam cobranças abertas via `CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao registrar a liquidação de uma obrigação local ou de uma cobrança/rateio.
- **Ação obrigatória (THEN):** Usar `SETTLEMENT` para liquidações locais e `CLAIM_PAYMENT`/`CLAIM_RECEIPT` para liquidações de cobranças originadas por `CLAIM_OPENING`.
- **Antipadrão (NEVER):** Usar `SETTLEMENT` para liquidar cobranças de rateio inter-contextos ou usar `CLAIM_PAYMENT`/`CLAIM_RECEIPT` para faturas locais sem claim.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 12

### [DIR-DB-028] Invariante de conciliação unilateral (`EntryType.ADJUSTMENT`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** `Entry` com `type = ADJUSTMENT` é a única exceção unilateral do razão: deve conter exatamente 1 `Movement` ($n = 1$) apontando para a conta conciliada, com `amount` igual ao delta ($\Delta$) assinado necessário para que `SUM(amount)` alcance o saldo real apurado.
- **Gatilho (WHEN):** Ao criar uma `Entry` com `type = ADJUSTMENT`.
- **Ação obrigatória (THEN):** Inserir exatamente 1 `Movement` na conta conciliada contendo o delta ($\Delta$) assinado da conciliação física.
- **Antipadrão (NEVER):** Criar categorias de ajuste, contas técnicas de patrimônio ou pernas fictícias para "fechar" um `ADJUSTMENT` em soma zero.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 13, Alinhamento arquitetural (item 1)

### [DIR-DB-029] Estorno append-only via `EntryType.REVERSAL`

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Toda `Entry` com `type = REVERSAL` deve preencher `reversesEntryId` (único por `Entry` estornada) e conter `Movements` espelhando os da `Entry` original com sinais invertidos, mantendo o razão append-only.
- **Gatilho (WHEN):** Ao estornar uma `Entry` existente.
- **Ação obrigatória (THEN):** Criar uma nova `Entry` do tipo `REVERSAL` apontando para `reversesEntryId` com os mesmos `balanceId` e `amount` invertidos (`-amount`).
- **Antipadrão (NEVER):** Alterar/deletar a `Entry` original para estorná-la ou criar mais de um `REVERSAL` para o mesmo `reversesEntryId`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 14

### [DIR-DB-030] Relógio duplo: `dueDate` vs `competanceDate`

- **Escopo:** `Entry`
- **Invariante:** `Entry.dueDate` rege o fluxo de caixa (carteira líquida) e `Entry.competanceDate` rege a obrigação e o enquadramento no ciclo de apuração.
- **Gatilho (WHEN):** Ao gravar datas de uma `Entry` ou agregar faturas/ciclos e fluxo de caixa.
- **Ação obrigatória (THEN):** Usar `dueDate` para caixa e `competanceDate` para competência e janela de ciclos/faturas.
- **Antipadrão (NEVER):** Usar `dueDate` no lugar de `competanceDate` para enquadrar lançamentos em ciclos de competência/faturas.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 4

### [DIR-DB-031] Preenchimento e nulabilidade de `Entry.competanceDate`

- **Escopo:** `Entry`
- **Invariante:** `Entry.competanceDate` só pode ser `NULL` em lançamentos sem competência orçamentária/de ciclo (ex.: `TRANSFER` entre carteiras); nos demais lançamentos deve ser preenchido, usando `competanceDate = dueDate` em transações à vista simples.
- **Gatilho (WHEN):** Ao criar uma `Entry`.
- **Ação obrigatória (THEN):** Preencher `competanceDate` (`= dueDate` quando à vista sem competência estendida) e deixar `NULL` apenas quando o lançamento não possuir competência de ciclo/orçamento.
- **Antipadrão (NEVER):** Deixar `competanceDate = NULL` em lançamentos com relevância orçamentária ou de ciclo.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 4, Pergunta 15

### [DIR-DB-032] Imutabilidade da compra original em rateios (`CLAIM_OPENING`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Rateios de despesas inter-contextos nunca modificam a `Entry` da compra original no contexto de quem pagou; o vínculo de cobrança é criado por meio de nova `Entry` com `type = CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao dividir/ratear uma compra já registrada entre contextos.
- **Ação obrigatória (THEN):** Preservar intacta a `Entry` original e registrar o rateio via `CLAIM_OPENING`.
- **Antipadrão (NEVER):** Editar valores ou `Movements` da compra original para refletir divisões posteriores.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Bloco 5

### [DIR-DB-033] Cardinalidade e direção exatas de `FriendshipEdge`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipDirection`
- **Invariante:** Todo `Friendship` deve possuir exatamente 2 registros em `FriendshipEdge` — uma `OUTGOING` e uma `INCOMING` — conectando duas `Parties` distintas (`partyA != partyB`).
- **Gatilho (WHEN):** Ao criar ou modificar registros em `Friendship` e `FriendshipEdge`.
- **Ação obrigatória (THEN):** Criar sempre o par completo (`1 OUTGOING` + `1 INCOMING`) apontando para duas `Parties` diferentes.
- **Antipadrão (NEVER):** Persistir `Friendship` com 0, 1 ou 3+ edges, auto-amizade (`partyA == partyB`), ou duas edges com a mesma `direction`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (pergunta 1)

### [DIR-DB-034] Confirmação de upload em `Attachment`

- **Escopo:** `Attachment`, `AttachmentStatus`
- **Invariante:** Todo `Attachment` inicia com `status = PENDING` (`confirmedAt IS NULL`) e, ao transitar para `status = CONFIRMED`, deve ter `confirmedAt IS NOT NULL`.
- **Gatilho (WHEN):** Ao criar um registro de `Attachment` ou confirmar a conclusão do upload.
- **Ação obrigatória (THEN):** Criar como `PENDING` e preencher `confirmedAt` no momento da transição para `CONFIRMED`.
- **Antipadrão (NEVER):** Marcar `Attachment.status = CONFIRMED` com `confirmedAt = NULL`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 25

### [DIR-DB-035] Descontinuação de comprovantes de transação (`ENTRY_RECEIPT`)

- **Escopo:** `Attachment`, `AttachmentPurpose`
- **Invariante:** O suporte a comprovantes de transação (`AttachmentPurpose.ENTRY_RECEIPT`) está descontinuado/fora de escopo no momento; `Attachment` não possui relação com `Entry`.
- **Gatilho (WHEN):** Ao evoluir ou manter a modelagem de `Attachment`.
- **Ação obrigatória (THEN):** Tratar `ENTRY_RECEIPT` como descontinuado/fora de escopo e manter `Attachment` desacoplado de `Entry`.
- **Antipadrão (NEVER):** Criar chaves estrangeiras entre `Attachment` e `Entry` ou implementar persistência para `ENTRY_RECEIPT`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Pergunta 26, Alinhamento arquitetural (item 5)

### [DIR-DB-036] Unicidade por par `{A, B}` e hard delete em `Friendship`

- **Escopo:** `Friendship`, `FriendshipEdge`
- **Invariante:** Pode existir no máximo um `Friendship` conectando o mesmo par de `Parties` `{A, B}`; desfazer amizade utiliza hard delete em `Friendship` (cascateando `FriendshipEdge` via `onDelete: Cascade`), sem soft delete.
- **Gatilho (WHEN):** Ao criar uma nova solicitação de `Friendship` ou ao desfazer uma amizade.
- **Ação obrigatória (THEN):** Verificar ausência de `Friendship` existente entre `{A, B}` antes de inserir e executar `DELETE` físico em `Friendship` ao desfazer o vínculo.
- **Antipadrão (NEVER):** Criar dois `Friendship` simultâneos para o mesmo par `{A, B}` ou manter soft delete (`deletedAt`/`removedAt`) em `Friendship`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 2 e 3)

### [DIR-DB-037] `Friendship` com `Party` sem `Auth` nasce `PENDING`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`, `Party`, `Auth`
- **Invariante:** `FriendshipEdge` referencia `Party` (permitindo `Parties` sem `Auth`), e solicitações envolvendo uma `Party` sem `Auth` nascem com `status = PENDING` para aceite por um `ADMIN`/gestor.
- **Gatilho (WHEN):** Ao criar um `Friendship` cuja `Party` destino não possui `Auth`.
- **Ação obrigatória (THEN):** Criar o `Friendship` com `status = PENDING` aguardando aceite do `ADMIN`/gestor responsável.
- **Antipadrão (NEVER):** Proibir `Party` sem `Auth` em `FriendshipEdge` ou auto-aceitar (`ACCEPTED`) a solicitação sem aprovação de um `ADMIN`.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 3 e 2b)

### [DIR-DB-038] Bloqueio unilateral por flag booleana em `FriendshipEdge`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`
- **Invariante:** O bloqueio é registrado por uma flag booleana na `FriendshipEdge` de quem aplicou o bloqueio (removendo `BLOCKED` de `FriendshipStatus`), preservando o `status` compartilhado e permitindo bloqueio independente em cada ponta.
- **Gatilho (WHEN):** Ao bloquear ou desbloquear outra `Party` em um `Friendship`.
- **Ação obrigatória (THEN):** Atualizar apenas a flag booleana de bloqueio na `FriendshipEdge` pertencente à `Party` que bloqueou, mantendo `Friendship.status` restrito a `PENDING`, `ACCEPTED` ou `DECLINED`.
- **Antipadrão (NEVER):** Usar `FriendshipStatus.BLOCKED` como estado compartilhado que exponha o bloqueio à outra ponta ou sobrescrever `FriendshipEdge.direction` para indicar o bloqueador.
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 4 e 1b)

### [DIR-DB-039] Pré-requisito de `Friendship` ativo e desbloqueado para convites e `CLAIM_OPENING`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`, `ContextMember`, `Entry`, `EntryType`
- **Invariante:** Convites de `FinancialContext` e novos lançamentos `CLAIM_OPENING` entre duas `Parties` exigem `Friendship` com `status = ACCEPTED` e ambas as `FriendshipEdge` desbloqueadas; se qualquer ponta estiver bloqueada, a gravação deve ser rejeitada.
- **Gatilho (WHEN):** Ao criar convite de `ContextMember` ou abrir cobrança/rateio (`EntryType.CLAIM_OPENING`) entre usuários.
- **Ação obrigatória (THEN):** Validar que existe `Friendship` com `status = ACCEPTED` e nenhuma das duas `FriendshipEdge` marcada como bloqueada antes de persistir.
- **Antipadrão (NEVER):** Persistir `CLAIM_OPENING` ou convite de contexto quando não houver amizade aceita ou quando qualquer uma das duas edges estiver bloqueada (não fingir sucesso gravando só um lado no razão).
- **Verificação:** ? (preencho depois)
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 6 e 4b)

---

## Conflitos

1. **Remoção de `Movement.direction` vs. Obrigatoriedade atual no schema** — _Bloco 3 vs. schema / Pergunta 16 / Alinhamento arquitetural (item 6)_:
   - O Bloco 3 define `Movement.amount` assinado como única fonte da verdade (`SUM(amount)`), mas `Movement.direction` ainda é obrigatório no schema atual enquanto o impacto de sua remoção via migration é avaliado no código (regra transitória `DIR-DB-025`).

---

## Fora do escopo do banco

- **Apresentação visual de sinais na interface** (_Bloco 3_): interpretar e formatar na UI o sinal absoluto de `Movement.amount` conforme o `BalanceType`.
- **Ocultação de contas removidas na UI** (_Pergunta 2_): esconder `Balance` com `removedAt IS NOT NULL` das listagens/telas ativas.
- **Autorização e controle de acesso por contexto e papel** (_Bloco 1, Perguntas 20 e 22_): restringir acesso de leitura/escrita em `FinancialContext` a membros com `status = ACTIVE` e aplicar permissões operacionais de `OWNER`, `ADMIN`, `MEMBER` e `DEPENDENT`.
- **Restrições por e-mail não verificado (`Auth.emailVerifiedAt`)** (_Pergunta 19_): não bloquear uso básico no MVP (ou restringir apenas convites/compartilhamento) enquanto `emailVerifiedAt IS NULL`.
- **Equalização orçamentária em cobranças em cascata** (_Bloco 5_): equalizar categorias de devedor e credor na camada de aplicação/serviço e views, evitando lançamentos artificiais de soma zero no banco.
- **Status derivado de ciclo (`PAID` vs `TRANSFERRED`)** (_Bloco 5_): computar na aplicação/views `PAID` apenas quando liquidado via `WALLET` e `TRANSFERRED` quando transferido para fatura `CREDIT` ou cobrado via claim.
- **Orquestração de upload em duas etapas e limpeza periódica de `Attachment`** (_Pergunta 25_): geração de URL pré-assinada, callback de confirmação e job de expiração de registros `PENDING` antigos usando o índice `(status, createdAt)`.
- **Deduplicação/vínculo automático via `Party.documentNumber`** (_Pergunta 18_): fluxo futuro de aplicação para a etapa de social e gerência de dependentes.
- **Privacidade da resposta de bloqueio na aplicação** (_Alinhamento de `Friendship`_): ao rejeitar convite ou `CLAIM_OPENING` por bloqueio em `FriendshipEdge`, retornar erro genérico sem revelar que o usuário foi bloqueado e ocultar a flag de bloqueio da outra ponta nas leituras.
