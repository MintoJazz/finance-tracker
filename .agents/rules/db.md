# Diretrizes de Banco de Dados (`FinanceTracker`)

Nível: **como gravar e apurar** (schema e ledger). O fato de negócio que cada regra garante está em `domain.md`, apontado por `Implementa:`; em caso de dúvida sobre o *porquê*, leia só a `DIR-DOM` citada.

### [DIR-DB-001] Desacoplamento entre `Party` e `Auth`

- **Escopo:** `Party`, `Auth`
- **Invariante:** Toda credencial `Auth` pertence a uma `Party`, mas uma `Party` pode existir sem `Auth` (contrapartes, dependentes e contatos externos).
- **Gatilho (WHEN):** Ao cadastrar uma pessoa/entidade externa ou um usuário autenticável.
- **Ação obrigatória (THEN):** Criar `Auth` apenas para `Party` que realiza login no sistema.
- **Antipadrão (NEVER):** Exigir registro em `Auth` para criar ou referenciar uma `Party`.
- **Verificação:** schema — `Auth.partyId` é FK única e `Party.auth` é opcional no schema Prisma. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 1
- **Implementa:** `DIR-DOM-001`

### [DIR-DB-002] Gestão de dependentes via `ContextMember`

- **Escopo:** `Party`, `ContextMember`, `ContextMemberRole`
- **Invariante:** A gestão de dependentes fica restrita ao nível de permissão no espaço financeiro (`ContextMemberRole.DEPENDENT` sob gestão de um membro `ADMIN`), dispensando amarrações genealógicas ou guardião legal rígido em `Party` (inclusive permitindo que `Party` com `Auth` seja gerenciada em um contexto).
- **Gatilho (WHEN):** Ao modelar ou gerenciar dependentes e usuários monitorados.
- **Ação obrigatória (THEN):** Representar a gestão via `ContextMember` (`ADMIN` e `DEPENDENT`) no `FinancialContext`, sem exigir vínculo rígido em `Party.managedByPartyId`.
- **Antipadrão (NEVER):** Exigir amarração genealógica/guardião legal rígido no cadastro de `Party` ou proibir que uma `Party` com `Auth` seja gerenciada via contexto.
- **Verificação:** revisão — Permissões de dependente dependem de regra de papel ainda sem implementação. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 17, Alinhamento arquitetural (item 2)
- **Implementa:** `DIR-DOM-003`

### [DIR-DB-003] Isolamento multi-tenant via `FinancialContext`

- **Escopo:** `FinancialContext`, `Balance`, `ContextMember`
- **Invariante:** Todo `Balance` pertence a exatamente um `FinancialContext`, que delimita a fronteira do livro-razão.
- **Gatilho (WHEN):** Ao criar ou associar contas (`Balance`) e membros (`ContextMember`).
- **Ação obrigatória (THEN):** Vincular toda conta e participação de membro a um `FinancialContext` explícito.
- **Exceção:** `Entries` de cobrança entre espaços (`CLAIM_OPENING`, `CLAIM_PAYMENT`, `CLAIM_RECEIPT`) podem ter `Movements` em contas de contextos diferentes (credor e devedor), conforme `DIR-DB-043` e `DIR-DB-044`. Cada `Balance` continua pertencendo a um único contexto.
- **Antipadrão (NEVER):** Criar `Balance` sem `contextId` ou misturar livros-razão fora da fronteira de `FinancialContext`.
- **Verificação:** check:db + check:rules + teste — `DIR-DB-003/entry-single-context`; SQL cru coberto por `DIR-ARQ-011`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 1
- **Implementa:** `DIR-DOM-002`

### [DIR-DB-004] Semântica de `ContextMemberRole`

- **Escopo:** `ContextMember`, `ContextMemberRole`
- **Invariante:** `OWNER` identifica o contexto principal de uma `Party`, `ADMIN` identifica quem gerencia um grupo ou dependente, `MEMBER` identifica membros de um grupo e `DEPENDENT` identifica uma `Party` gerenciada sem login ou com acesso restrito.
- **Gatilho (WHEN):** Ao atribuir ou alterar `ContextMember.role`.
- **Ação obrigatória (THEN):** Atribuir o papel conforme a natureza do vínculo da `Party` com o `FinancialContext`.
- **Antipadrão (NEVER):** Usar `OWNER` para administradores de grupo ou confundir `MEMBER` com `DEPENDENT`.
- **Verificação:** revisão — Semântica de papéis. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 20
- **Implementa:** `DIR-DOM-003`

### [DIR-DB-005] Governança mínima de `FinancialContext` (`OWNER` ou `ADMIN`)

- **Escopo:** `FinancialContext`, `ContextMember`, `ContextMemberRole`, `ContextMemberStatus`
- **Invariante:** Todo `FinancialContext` deve conter obrigatoriamente pelo menos um `ContextMember` ativo (`status = ACTIVE`) com privilégio de gestão (`role` em `OWNER` ou `ADMIN`), acomodando espaços individuais, grupos e espaços de dependentes.
- **Gatilho (WHEN):** Ao criar, atualizar `role`, remover ou alterar `status` de um `ContextMember`.
- **Ação obrigatória (THEN):** Garantir que sempre permaneça ao menos um membro ativo com `role = OWNER` ou `role = ADMIN` no contexto.
- **Antipadrão (NEVER):** Excluir, inativar ou rebaixar o último membro ativo com privilégios de gestão (`OWNER` ou `ADMIN`) de um `FinancialContext`.
- **Verificação:** check:db — `DIR-DB-005/context-has-manager`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 21, Alinhamento arquitetural (item 2)
- **Implementa:** `DIR-DOM-004`

### [DIR-DB-006] Ciclo de vida e datas de `ContextMemberStatus`

- **Escopo:** `ContextMember`, `ContextMemberStatus`
- **Invariante:** `PENDING` exige `joinedAt IS NULL`, `ACTIVE` exige `joinedAt IS NOT NULL` e `REMOVED` exige `removedAt IS NOT NULL` (soft delete).
- **Gatilho (WHEN):** Ao convidar, aceitar ou remover um membro de um `FinancialContext`.
- **Ação obrigatória (THEN):** Criar convite com `status = PENDING` e `joinedAt = NULL`; no aceite atualizar para `ACTIVE` preenchendo `joinedAt`; na saída/remoção atualizar para `REMOVED` preenchendo `removedAt`.
- **Antipadrão (NEVER):** Deletar fisicamente o registro de `ContextMember` na remoção ou marcar `ACTIVE`/`REMOVED` sem preencher a data correspondente.
- **Verificação:** check:db — `DIR-DB-006/member-status-dates`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 22
- **Implementa:** `DIR-DOM-005`

### [DIR-DB-007] Categorias contábeis modeladas como `Balance`

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** Toda categoria contábil é representada por um registro em `Balance` com `balanceType = CATEGORY`.
- **Gatilho (WHEN):** Ao criar ou consultar categorias orçamentárias/DRE.
- **Ação obrigatória (THEN):** Persistir categorias na tabela `Balance` com `balanceType = CATEGORY`.
- **Antipadrão (NEVER):** Criar tabela separada de categorias fora do plano de contas de `Balance`.
- **Verificação:** revisão — Definição de modelagem (categoria = `Balance` `CATEGORY`). Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 2
- **Implementa:** `DIR-DOM-007`

### [DIR-DB-008] Lançamentos em categorias restritos a nós folha

- **Escopo:** `Balance`, `BalanceType`, `Movement`
- **Invariante:** Todo `Movement` que aponta para um `Balance` com `balanceType = CATEGORY` deve referenciar uma subcategoria (`parentId IS NOT NULL`).
- **Gatilho (WHEN):** Ao inserir `Movement` em conta do tipo `CATEGORY`.
- **Ação obrigatória (THEN):** Validar que a categoria alvo possui `parentId IS NOT NULL` (categorias raiz atuam apenas como agrupadores).
- **Antipadrão (NEVER):** Registrar `Movement` diretamente em uma categoria raiz (`balanceType = CATEGORY` e `parentId IS NULL`).
- **Verificação:** check:db — `DIR-DB-008/category-movement-on-leaf`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 2
- **Implementa:** `DIR-DOM-007`

### [DIR-DB-009] Contas patrimoniais sempre como nós raiz

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** `Balance` com `balanceType` em (`WALLET`, `CREDIT`, `RESERVE`) deve sempre ter `parentId IS NULL`.
- **Gatilho (WHEN):** Ao criar ou atualizar `Balance` dos tipos `WALLET`, `CREDIT` ou `RESERVE`.
- **Ação obrigatória (THEN):** Manter `parentId = NULL` para esses tipos de conta.
- **Antipadrão (NEVER):** Aninhar `WALLET`, `CREDIT` ou `RESERVE` como filha de outro `Balance`.
- **Verificação:** check:db — `DIR-DB-009/patrimonial-is-root`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 3
- **Implementa:** `DIR-DOM-008`

### [DIR-DB-010] Herança recursiva de categoria via `parentId`

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** Contas de obrigação, amortização ou repasse (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`) mantêm a hierarquia pura em `Balance.parentId` (sem colunas relacionais adicionais) e herdam sua classificação orçamentária (DRE) do primeiro ancestral na árvore cujo `balanceType = CATEGORY`. **Repasse:** um `PAYABLE` ou `RECEIVABLE` que só repassa valores para a contraparte de sentido oposto tem `parentId` apontando para essa contraparte (`RECEIVABLE → PAYABLE` ou `PAYABLE → RECEIVABLE`), nunca para `CATEGORY`; da dupla, um aponta para `CATEGORY` e o outro para a contraparte, e repasses podem se encadear. **Exceção:** um `PAYABLE` originado por `CLAIM_OPENING` pode permanecer temporariamente com `parentId IS NULL` enquanto aguarda aceite do devedor (`DIR-DB-043`) — e, por consequência, o repasse cujo `parentId` aponta para ele também permanece temporariamente sem ancestral `CATEGORY` até o aceite.
- **Gatilho (WHEN):** Ao criar contas `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT` (inclusive em repasses encadeados), ao aceitar uma cobrança ou ao resolver a categoria orçamentária de uma conta.
- **Ação obrigatória (THEN):** Apontar `parentId` para a subcategoria `CATEGORY` ou, em repasse, para a contraparte de sentido oposto, garantindo que a subida recursiva em `parentId` alcance um ancestral `CATEGORY` — admitindo ausência temporária de ancestral `CATEGORY` exclusivamente para `PAYABLE` de `CLAIM_OPENING` pendente de aceite e para o repasse vinculado a ele.
- **Antipadrão (NEVER):** Adicionar novas colunas relacionais de categoria em `Balance`, apontar repasse diretamente para `CATEGORY`, criar `RECEIVABLE` raiz, `INSTALLMENT` ou `PAYABLE` local sem ancestral `CATEGORY`, ou manter `parentId = NULL` em `PAYABLE` de cobrança após o aceite.
- **Verificação:** check:db — `DIR-DB-010/commitment-has-category-ancestor` (exclui contas de cobrança à espera de aceite). Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 2, Bloco 5, Alinhamento arquitetural (item 3), Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)
- **Implementa:** `DIR-DOM-009`

### [DIR-DB-011] Soft delete de `Balance` via `removedAt`

- **Escopo:** `Balance`, `Movement`
- **Invariante:** Um `Balance` com `removedAt IS NOT NULL` não pode receber novos `Movements` e não deve ser excluído fisicamente, preservando histórico e filhos (`onDelete: Restrict`).
- **Gatilho (WHEN):** Ao remover um `Balance` ou ao criar um novo `Movement`.
- **Ação obrigatória (THEN):** Preencher `removedAt` na remoção e rejeitar criação de novos `Movements` em `Balance` com `removedAt IS NOT NULL`.
- **Antipadrão (NEVER):** Executar `DELETE` físico em `Balance` com histórico ou aceitar novos `Movements` em conta já marcada com `removedAt`.
- **Verificação:** check:db — `DIR-DB-011/no-movement-after-removal` (2 ocorrências do seed na allowlist). Estado: catraca (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 2
- **Implementa:** `DIR-DOM-010`

### [DIR-DB-012] `BalanceType.RESERVE` sem aplicação prática atual

- **Escopo:** `BalanceType`
- **Invariante:** `RESERVE` é reservado para funcionalidade futura de apartar dinheiro real da carteira principal (`?` sem regras operacionais definidas no momento).
- **Gatilho (WHEN):** Ao modelar ou implementar fluxos atuais de contas.
- **Ação obrigatória (THEN):** Manter o valor no enum sem assumir regras operacionais definitivas até especificação futura.
- **Antipadrão (NEVER):** Inventar regras de negócio rígidas para `RESERVE` no estágio atual.
- **Verificação:** revisão — Sem regra operacional definida. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** ? (feature futura)
- **Origem:** Pergunta 1
- **Implementa:** `DIR-DOM-012`

### [DIR-DB-013] Distinção entre `Agreement.endsAt` e `Agreement.isActive`

- **Escopo:** `Agreement`
- **Invariante:** `endsAt` define a data de término planejado do contrato, enquanto `isActive = false` pausa ou encerra antecipadamente a geração de novos ciclos sem alterar o histórico.
- **Gatilho (WHEN):** Ao configurar prazo de um `Agreement` ou pausar/encerrar antecipadamente sua recorrência.
- **Ação obrigatória (THEN):** Usar `endsAt` para término planejado e `isActive = false` para interrupção antecipada de novos ciclos.
- **Antipadrão (NEVER):** Sobrescrever ou apagar histórico passado ao definir `isActive = false`, ou confundir término planejado com pausa manual.
- **Verificação:** revisão — Semântica de `endsAt` × `isActive`. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 4
- **Implementa:** `DIR-DOM-013`

### [DIR-DB-014] Combinação de `CycleFrequency` e `Agreement.interval`

- **Escopo:** `Agreement`, `CycleFrequency`
- **Invariante:** `interval` atua como multiplicador de `frequency` (`WEEKLY`, `MONTHLY`, `YEARLY`), e `frequency = ONCE` representa compromisso único sem recorrência com `interval = 1`.
- **Gatilho (WHEN):** Ao criar ou atualizar um `Agreement`.
- **Ação obrigatória (THEN):** Definir `interval = 1` quando `frequency = ONCE` e usar `interval >= 1` como multiplicador nas frequências recorrentes.
- **Antipadrão (NEVER):** Criar `Agreement` com `frequency = ONCE` e `interval != 1` ou tratar `ONCE` como recorrente.
- **Verificação:** check:db — `DIR-DB-014/once-has-interval-1`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 5
- **Implementa:** `DIR-DOM-014`

### [DIR-DB-015] Fatiamento de ciclos (_Forward-Projecting Cycle_) a partir de `startsAt`

- **Escopo:** `Agreement`, `CycleRule`
- **Invariante:** Ciclos seguem o padrão _Forward-Projecting Cycle_ com corte truncado em `Agreement.startsAt`: o 1º ciclo inicia estritamente em `startsAt` (sem retroagir), tem `firstClosingDate` no primeiro `closingDay` que satisfaça `closingDate >= startsAt`, vence no `dueDay` vinculado a esse fechamento (`firstDueDate`), e os ciclos subsequentes são contíguos ($\text{startDate}_i = \text{closingDate}_{i-1} + 1\text{ dia}$ até o próximo `closingDate`).
- **Gatilho (WHEN):** Ao apurar ou projetar o primeiro ciclo e os ciclos subsequentes de um `Agreement` conforme a `CycleRule` vigente.
- **Ação obrigatória (THEN):** Iniciar o 1º ciclo em `startsAt`, projetar o primeiro fechamento para o mês seguinte se `startsAt` ultrapassar o `closingDay` do mês corrente, vincular `firstDueDate` a esse fechamento e encadear ciclos contíguos a partir de `closingDate_{i-1} + 1 dia`.
- **Antipadrão (NEVER):** Retroagir a competência do 1º ciclo para antes de `Agreement.startsAt` ou gerar lacunas/sobreposições entre ciclos subsequentes.
- **Verificação:** teste — `cycles/application/services/cycle-window.engine.spec.ts`, `recurrences/application/services/recurrence-schedule.calculator.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 6, Alinhamento arquitetural (item 4)
- **Implementa:** `DIR-DOM-015`

### [DIR-DB-016] `dueMonth` e `closingMonth` restritos a `YEARLY`

- **Escopo:** `CycleRule`, `Agreement`, `CycleFrequency`
- **Invariante:** `CycleRule.dueMonth` e `CycleRule.closingMonth` só podem ser preenchidos quando o `Agreement` associado tem `frequency = YEARLY`; em frequências menores devem ser `NULL`.
- **Gatilho (WHEN):** Ao criar ou validar uma `CycleRule`.
- **Ação obrigatória (THEN):** Preencher `dueMonth`/`closingMonth` apenas para `Agreement.frequency = YEARLY` e mantê-los `NULL` para `ONCE`, `WEEKLY` e `MONTHLY`.
- **Antipadrão (NEVER):** Preencher `dueMonth` ou `closingMonth` em `CycleRule` de contratos não anuais.
- **Verificação:** check:db — `DIR-DB-016/months-only-yearly`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 7
- **Implementa:** `DIR-DOM-016`

### [DIR-DB-017] Janela de ciclo (`closingDay`) não exclusiva de `CREDIT`

- **Escopo:** `CycleRule`, `Balance`, `BalanceType`
- **Invariante:** `CycleRule.closingDay` (e janela de início/fim do ciclo) pode ser usado tanto em contas `CREDIT` quanto em contas `PAYABLE` e `RECEIVABLE` (`?` não especificado quando `closingDay` é obrigatório em `CREDIT`).
- **Gatilho (WHEN):** Ao criar `CycleRule` para contas `CREDIT`, `PAYABLE` ou `RECEIVABLE`.
- **Ação obrigatória (THEN):** Permitir definição de data de início e fim (`closingDay`) também para `PAYABLE` e `RECEIVABLE`.
- **Antipadrão (NEVER):** Restringir `closingDay` exclusivamente a `BalanceType.CREDIT`.
- **Verificação:** revisão — Regra em aberto (`?` sobre obrigatoriedade em `CREDIT`). Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 8
- **Implementa:** `DIR-DOM-016`

### [DIR-DB-018] Versionamento imutável de `CycleRule` via `effectiveFrom`

- **Escopo:** `CycleRule`
- **Invariante:** Alterações de dia de vencimento ou fechamento devem gerar uma nova `CycleRule` com `effectiveFrom` correspondente, preservando as regras anteriores para não reescrever ciclos/faturas passados.
- **Gatilho (WHEN):** Ao alterar datas de vencimento ou fechamento de um `Agreement`.
- **Ação obrigatória (THEN):** Inserir novo registro em `CycleRule` com `effectiveFrom` distinto (respeitando `@@unique([agreementId, effectiveFrom])`).
- **Antipadrão (NEVER):** Sobrescrever `dueDay`, `dueMonth`, `closingDay` ou `closingMonth` de uma `CycleRule` histórica já vigente em ciclos passados.
- **Verificação:** teste — Specs de ajuste de prazos: `installments/.../adjust-installment-deadlines.use-case.spec.ts`, `installment-prisma.repository.spec.ts`, `agreements/.../adjust-agreement.use-cases.spec.ts`. Estado: parcial (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 9
- **Implementa:** `DIR-DOM-017`

### [DIR-DB-019] Valor esperado do ciclo via somatório positivo de `AgreementAmountEntry`

- **Escopo:** `AgreementAmountEntry`, `Agreement`, `BalanceType`
- **Invariante:** `AgreementAmountEntry.amount` é registrado sempre como valor absoluto positivo em centavos (com semântica de débito/crédito herdada do `BalanceType` associado), e o valor esperado de um ciclo é o somatório de `AgreementAmountEntry.amount` das entradas com `effectiveAt <= data de referência do ciclo`. Na agregação, o esperado só substitui `total_amount`/`remaining_amount` de um ciclo sem movimentos enquanto `due_date >= hoje`; ciclo vencido sem movimentos tem os dois em zero e status `UNRECORDED`, e as listas de ciclos de um compromisso o omitem (`includeUnrecorded: false`).
- **Gatilho (WHEN):** Ao inserir `AgreementAmountEntry` ou calcular o valor esperado de um ciclo de `Agreement`.
- **Ação obrigatória (THEN):** Gravar `amount` como magnitude positiva em centavos e somar todos os registros do `agreementId` até a data de referência do ciclo.
- **Antipadrão (NEVER):** Gravar sinal de débito/crédito em `AgreementAmountEntry.amount` ou considerar apenas a última entrada ignorando o somatório acumulado até a data do ciclo; usar o esperado como valor de ciclo vencido sem movimentos.
- **Verificação:** check:db + teste — `DIR-DB-019/amount-entry-positive`; soma por data em `agreements/application/services/agreement-ledger.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 4, Pergunta 10, Alinhamento arquitetural (item 4)
- **Implementa:** `DIR-DOM-018`

### [DIR-DB-020] Faturas derivadas sem tabela física

- **Escopo:** `Movement`, `Entry`, `CycleRule`
- **Invariante:** O banco não possui tabela física de faturas; toda fatura é derivada dinamicamente agregando `Movements` filtrados por `competanceDate` dentro da janela definida pelas `CycleRules`.
- **Gatilho (WHEN):** Ao modelar persistência ou consultas de faturas de cartão.
- **Ação obrigatória (THEN):** Computar faturas a partir de `Movements`, `Entry.competanceDate` e `CycleRule`.
- **Antipadrão (NEVER):** Criar tabela física rígida para armazenar linhas/totais de fatura.
- **Verificação:** schema — Não existe tabela de fatura no schema; leitura em `cycles/infra/repositories/cycle-prisma.queries.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-019`

### [DIR-DB-021] Estrutura de despesas futuras recorrentes e obrigações pontuais

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `AgreementAmountEntry`
- **Invariante:** Despesas futuras recorrentes e obrigações pontuais utilizam `Balance` do tipo `PAYABLE`/`RECEIVABLE` com `Agreement`, `CycleRule` e `AgreementAmountEntry` (com `endsAt` preenchido quando houver prazo definido e liquidação via `SETTLEMENT` na `WALLET`); parcelamentos (tanto em fatura quanto mês a mês) utilizam `BalanceType.INSTALLMENT` (`DIR-DB-022`).
- **Gatilho (WHEN):** Ao registrar uma despesa futura recorrente ou obrigação pontual fora de parcelamento.
- **Ação obrigatória (THEN):** Criar `Balance` (`PAYABLE`/`RECEIVABLE`) associado a `Agreement`, `CycleRule` e `AgreementAmountEntry`, preenchendo `endsAt` quando houver término planejado.
- **Antipadrão (NEVER):** Modelar despesas recorrentes ou obrigações pontuais como `INSTALLMENT`, ou modelar parcelamentos (fatura ou mês a mês) como `PAYABLE`/`RECEIVABLE`.
- **Verificação:** revisão — Estrutura de recorrências e obrigações. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-021`

### [DIR-DB-022] Estrutura de parcelamentos (`INSTALLMENT` em fatura e mês a mês)

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `Entry`, `EntryType`
- **Invariante:** Todo parcelamento (em fatura de cartão ou mês a mês) gera um `Balance` do tipo `INSTALLMENT` (filho de subcategoria `CATEGORY`), um `Agreement` mensal finito (`endsAt` na última parcela) com `CycleRule` e $N$ `Entries` de `ACCRUAL` (`INSTALLMENT -v / CATEGORY +v`, com `dueDate = competanceDate` na data civil de cada parcela). Quando em fatura de cartão, cada parcela gera também uma `Entry` de `TRANSFER` (`INSTALLMENT +v / CREDIT -v`, mesma `dueDate = competanceDate`), transferindo a dívida para a fatura do cartão (`DIR-DB-026`, `DIR-DB-046`). No parcelamento mês a mês, a criação grava apenas os `ACCRUAL` (sem `TRANSFER` nem `SETTLEMENT`); a liquidação posterior de cada parcela ocorre via `SETTLEMENT` na `WALLET` (`WALLET -v / INSTALLMENT +v`, ancorado na janela da parcela conforme `DIR-DB-041`).
- **Gatilho (WHEN):** Ao registrar uma compra parcelada em cartão de crédito (em fatura) ou um parcelamento mês a mês (boleto/carnê).
- **Ação obrigatória (THEN):** Criar `Balance` `INSTALLMENT`, `Agreement` mensal com `CycleRule`, as $N$ entradas `ACCRUAL` e, somente quando em fatura, os respectivos `TRANSFER` (`INSTALLMENT -> CREDIT`).
- **Antipadrão (NEVER):** Usar `SETTLEMENT` para transferir parcelas de `INSTALLMENT` para `CREDIT`, gravar `SETTLEMENT` antecipado na criação do parcelamento mês a mês, liquidar parcelas em fatura diretamente na `WALLET` ou omitir o `Balance` `INSTALLMENT`.
- **Verificação:** check:db + teste — `DIR-DB-022/installment-under-subcategory`; escrita em `installment-prisma.repository.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-022`, `DIR-DOM-040`

### [DIR-DB-023] Valores monetários em centavos com sinal absoluto

- **Escopo:** `Movement`
- **Invariante:** `Movement.amount` é armazenado como inteiro em centavos já assinado (`+` ou `-`), permitindo apuração de saldo via `SUM(amount)`.
- **Gatilho (WHEN):** Ao persistir qualquer registro em `Movement`.
- **Ação obrigatória (THEN):** Gravar o valor em centavos como inteiro com sinal absoluto.
- **Antipadrão (NEVER):** Armazenar valores monetários em ponto flutuante ou gravar valores sempre positivos dependendo de coluna externa para definir o sinal.
- **Verificação:** schema + check:db — `Movement.amount` é `Int`; sinal coerente via `DIR-DB-025/direction-matches-sign`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 3

### [DIR-DB-024] Invariante de circulação (soma zero para `type != ADJUSTMENT`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Para toda `Entry` com `type != ADJUSTMENT` (`DIRECT`, `TRANSFER`, `ACCRUAL`, `SETTLEMENT`, `CLAIM_*`, `REVERSAL`), deve haver obrigatoriamente $n \ge 2$ `Movements` e soma algébrica igual a zero ($\sum \text{Movement.amount} = 0$).
- **Gatilho (WHEN):** Ao criar uma `Entry` com `type != ADJUSTMENT` e seus `Movements`.
- **Ação obrigatória (THEN):** Garantir ao menos 2 `Movements` vinculados ao `entryId` cuja soma de `amount` seja exatamente `0`.
- **Antipadrão (NEVER):** Persistir `Entry` de circulação (`type != ADJUSTMENT`) com menos de 2 `Movements` ou desbalanceada ($\sum \text{amount} \neq 0$).
- **Verificação:** check:db — `DIR-DB-024/entry-sums-zero`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 3, Alinhamento arquitetural (item 1)

### [DIR-DB-025] `Movement.amount` como fonte única da verdade vs. `Movement.direction` legado

- **Escopo:** `Movement`, `MovementDirection`
- **Invariante:** `Movement.amount` assinado é a única fonte da verdade para cálculos de saldo (`SUM(amount)`); enquanto `Movement.direction` persistir no schema (em avaliação para remoção definitiva via migration), deve ser tratada apenas como campo derivado/legado.
- **Gatilho (WHEN):** Ao inserir `Movement` ou apurar saldos enquanto a coluna `direction` ainda existir no schema.
- **Ação obrigatória (THEN):** Calcular saldos exclusivamente via `SUM(Movement.amount)` e preencher `direction` apenas como dado derivado/legado.
- **Antipadrão (NEVER):** Usar `Movement.direction` como fonte da verdade para saldo ou para inverter/contradizer o sinal gravado em `amount`.
- **Verificação:** check:db — `DIR-DB-025/direction-matches-sign` (enquanto `direction` existir). Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 3, Pergunta 16, Alinhamento arquitetural (item 6)

### [DIR-DB-026] Escopo de `EntryType.DIRECT` vs `EntryType.TRANSFER`

- **Escopo:** `Entry`, `EntryType`, `Movement`, `BalanceType`
- **Invariante:** `DIRECT` representa lançamentos à vista envolvendo `CATEGORY`, enquanto `TRANSFER` move saldo sem tocar `CATEGORY`, podendo ocorrer entre contas patrimoniais/líquidas (`WALLET`, `RESERVE`) ou entre contas de obrigação/compromisso (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`, `CREDIT` — ver polaridade em `DIR-DB-045`).
- **Gatilho (WHEN):** Ao classificar uma `Entry` como `DIRECT` ou `TRANSFER`.
- **Ação obrigatória (THEN):** Usar `DIRECT` quando houver contrapartida em `CATEGORY` e `TRANSFER` quando a movimentação ocorrer apenas entre contas patrimoniais/líquidas (`WALLET`, `RESERVE`) ou entre contas de obrigação/compromisso (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`, `CREDIT`).
- **Antipadrão (NEVER):** Usar `TRANSFER` envolvendo `BalanceType.CATEGORY`, usar `DIRECT` para transferência pura entre contas, ou tratar `CREDIT` como conta patrimonial líquida impedindo `TRANSFER` a partir de `INSTALLMENT`.
- **Verificação:** revisão — Escolha de `DIRECT` × `TRANSFER` na escrita. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 11
- **Implementa:** `DIR-DOM-025`, `DIR-DOM-040`

### [DIR-DB-027] Distinção entre `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`

- **Escopo:** `Entry`, `EntryType`
- **Invariante:** `SETTLEMENT` liquida obrigações/faturas internas do próprio contexto, enquanto `CLAIM_PAYMENT` (lado do devedor) e `CLAIM_RECEIPT` (lado do credor) liquidam cobranças abertas via `CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao registrar a liquidação de uma obrigação local ou de uma cobrança/rateio.
- **Ação obrigatória (THEN):** Usar `SETTLEMENT` para liquidações locais e `CLAIM_PAYMENT`/`CLAIM_RECEIPT` para liquidações de cobranças originadas por `CLAIM_OPENING`.
- **Antipadrão (NEVER):** Usar `SETTLEMENT` para liquidar cobranças de rateio inter-contextos ou usar `CLAIM_PAYMENT`/`CLAIM_RECEIPT` para faturas locais sem claim.
- **Verificação:** revisão — `SETTLEMENT`/`CLAIM_*` sem escrita em produção. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 12
- **Implementa:** `DIR-DOM-026`, `DIR-DOM-040`

### [DIR-DB-028] Invariante de conciliação unilateral (`EntryType.ADJUSTMENT`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** `Entry` com `type = ADJUSTMENT` é a única exceção unilateral do razão: deve conter exatamente 1 `Movement` ($n = 1$) apontando para a conta conciliada, com `amount` igual ao delta ($\Delta$) assinado necessário para que `SUM(amount)` alcance o saldo real apurado.
- **Gatilho (WHEN):** Ao criar uma `Entry` com `type = ADJUSTMENT`.
- **Ação obrigatória (THEN):** Inserir exatamente 1 `Movement` na conta conciliada contendo o delta ($\Delta$) assinado da conciliação física.
- **Antipadrão (NEVER):** Criar categorias de ajuste, contas técnicas de patrimônio ou pernas fictícias para "fechar" um `ADJUSTMENT` em soma zero.
- **Verificação:** check:db — `DIR-DB-028/adjustment-single-movement`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 13, Alinhamento arquitetural (item 1)
- **Implementa:** `DIR-DOM-028`, `DIR-DOM-040`

### [DIR-DB-029] Estorno append-only via `EntryType.REVERSAL`

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Toda `Entry` com `type = REVERSAL` deve preencher `reversesEntryId` (único por `Entry` estornada) e conter `Movements` espelhando os da `Entry` original com sinais invertidos, mantendo o razão append-only.
- **Gatilho (WHEN):** Ao estornar uma `Entry` existente.
- **Ação obrigatória (THEN):** Criar uma nova `Entry` do tipo `REVERSAL` apontando para `reversesEntryId` com os mesmos `balanceId` e `amount` invertidos (`-amount`).
- **Antipadrão (NEVER):** Alterar/deletar a `Entry` original para estorná-la ou criar mais de um `REVERSAL` para o mesmo `reversesEntryId`.
- **Verificação:** check:db + teste — `DIR-DB-029/reversal-links-original`, `DIR-DB-029/reversal-mirrors-original`; escrita em `installment-prisma.repository.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 14
- **Implementa:** `DIR-DOM-027` (exceção: `DIR-DB-048`; leitura: `DIR-DB-049`), `DIR-DOM-040`

### [DIR-DB-030] Relógio duplo: `dueDate` vs `competanceDate`

- **Escopo:** `Entry`
- **Invariante:** `Entry.dueDate` rege o fluxo de caixa (carteira líquida) e `Entry.competanceDate` rege a obrigação e o enquadramento no ciclo de apuração.
- **Gatilho (WHEN):** Ao gravar datas de uma `Entry` ou agregar faturas/ciclos e fluxo de caixa.
- **Ação obrigatória (THEN):** Usar `dueDate` para caixa e `competanceDate` para competência e janela de ciclos/faturas.
- **Antipadrão (NEVER):** Usar `dueDate` no lugar de `competanceDate` para enquadrar lançamentos em ciclos de competência/faturas.
- **Verificação:** revisão — Uso de `dueDate` × `competanceDate` por fluxo. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-023`

### [DIR-DB-031] Preenchimento e nulabilidade de `Entry.competanceDate`

- **Escopo:** `Entry`
- **Invariante:** `Entry.competanceDate` só pode ser `NULL` em lançamentos sem competência orçamentária/de ciclo (ex.: `TRANSFER` entre carteiras); nos demais lançamentos deve ser preenchido, usando `competanceDate = dueDate` em transações à vista simples.
- **Gatilho (WHEN):** Ao criar uma `Entry`.
- **Ação obrigatória (THEN):** Preencher `competanceDate` (`= dueDate` quando à vista sem competência estendida) e deixar `NULL` apenas quando o lançamento não possuir competência de ciclo/orçamento.
- **Antipadrão (NEVER):** Deixar `competanceDate = NULL` em lançamentos com relevância orçamentária ou de ciclo.
- **Verificação:** check:db — `DIR-DB-031/competence-only-null-on-transfer`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 4, Pergunta 15
- **Implementa:** `DIR-DOM-023`

### [DIR-DB-032] Imutabilidade da compra original em rateios (`CLAIM_OPENING`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Rateios de despesas inter-contextos nunca modificam a `Entry` da compra original no contexto de quem pagou; o vínculo de cobrança é criado por meio de nova `Entry` com `type = CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao dividir/ratear uma compra já registrada entre contextos.
- **Ação obrigatória (THEN):** Preservar intacta a `Entry` original e registrar o rateio via `CLAIM_OPENING`.
- **Antipadrão (NEVER):** Editar valores ou `Movements` da compra original para refletir divisões posteriores.
- **Verificação:** revisão — Rateio sem escrita em produção. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Bloco 5
- **Implementa:** `DIR-DOM-029`

### [DIR-DB-033] Cardinalidade e direção exatas de `FriendshipEdge`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipDirection`
- **Invariante:** Todo `Friendship` deve possuir exatamente 2 registros em `FriendshipEdge` — uma `OUTGOING` e uma `INCOMING` — conectando duas `Parties` distintas (`partyA != partyB`).
- **Gatilho (WHEN):** Ao criar ou modificar registros em `Friendship` e `FriendshipEdge`.
- **Ação obrigatória (THEN):** Criar sempre o par completo (`1 OUTGOING` + `1 INCOMING`) apontando para duas `Parties` diferentes.
- **Antipadrão (NEVER):** Persistir `Friendship` com 0, 1 ou 3+ edges, auto-amizade (`partyA == partyB`), ou duas edges com a mesma `direction`.
- **Verificação:** check:db — `DIR-DB-033/friendship-two-edges` — pulada até BUG-003. Estado: pendente (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (pergunta 1)
- **Implementa:** `DIR-DOM-032`

### [DIR-DB-034] Confirmação de upload em `Attachment`

- **Escopo:** `Attachment`, `AttachmentStatus`
- **Invariante:** Todo `Attachment` inicia com `status = PENDING` (`confirmedAt IS NULL`) e, ao transitar para `status = CONFIRMED`, deve ter `confirmedAt IS NOT NULL`.
- **Gatilho (WHEN):** Ao criar um registro de `Attachment` ou confirmar a conclusão do upload.
- **Ação obrigatória (THEN):** Criar como `PENDING` e preencher `confirmedAt` no momento da transição para `CONFIRMED`.
- **Antipadrão (NEVER):** Marcar `Attachment.status = CONFIRMED` com `confirmedAt = NULL`.
- **Verificação:** check:db — `DIR-DB-034/attachment-confirmation`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 25

### [DIR-DB-035] Descontinuação de comprovantes de transação (`ENTRY_RECEIPT`)

- **Escopo:** `Attachment`, `AttachmentPurpose`
- **Invariante:** O suporte a comprovantes de transação (`AttachmentPurpose.ENTRY_RECEIPT`) está descontinuado/fora de escopo no momento; `Attachment` não possui relação com `Entry`.
- **Gatilho (WHEN):** Ao evoluir ou manter a modelagem de `Attachment`.
- **Ação obrigatória (THEN):** Tratar `ENTRY_RECEIPT` como descontinuado/fora de escopo e manter `Attachment` desacoplado de `Entry`.
- **Antipadrão (NEVER):** Criar chaves estrangeiras entre `Attachment` e `Entry` ou implementar persistência para `ENTRY_RECEIPT`.
- **Verificação:** schema — `Attachment` não tem relação com `Entry`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Pergunta 26, Alinhamento arquitetural (item 5)
- **Implementa:** `DIR-DOM-038`

### [DIR-DB-036] Unicidade por par `{A, B}` e hard delete em `Friendship`

- **Escopo:** `Friendship`, `FriendshipEdge`
- **Invariante:** Pode existir no máximo um `Friendship` conectando o mesmo par de `Parties` `{A, B}`; desfazer amizade utiliza hard delete em `Friendship` (cascateando `FriendshipEdge` via `onDelete: Cascade`), sem soft delete.
- **Gatilho (WHEN):** Ao criar uma nova solicitação de `Friendship` ou ao desfazer uma amizade.
- **Ação obrigatória (THEN):** Verificar ausência de `Friendship` existente entre `{A, B}` antes de inserir e executar `DELETE` físico em `Friendship` ao desfazer o vínculo.
- **Antipadrão (NEVER):** Criar dois `Friendship` simultâneos para o mesmo par `{A, B}` ou manter soft delete (`deletedAt`/`removedAt`) em `Friendship`.
- **Verificação:** check:db — `DIR-DB-036/friendship-unique-pair` — pulada até BUG-003. Estado: pendente (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 2 e 3)
- **Implementa:** `DIR-DOM-032`

### [DIR-DB-037] `Friendship` com `Party` sem `Auth` nasce `PENDING`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`, `Party`, `Auth`
- **Invariante:** `FriendshipEdge` referencia `Party` (permitindo `Parties` sem `Auth`), e solicitações envolvendo uma `Party` sem `Auth` nascem com `status = PENDING` para aceite por um `ADMIN`/gestor.
- **Gatilho (WHEN):** Ao criar um `Friendship` cuja `Party` destino não possui `Auth`.
- **Ação obrigatória (THEN):** Criar o `Friendship` com `status = PENDING` aguardando aceite do `ADMIN`/gestor responsável.
- **Antipadrão (NEVER):** Proibir `Party` sem `Auth` em `FriendshipEdge` ou auto-aceitar (`ACCEPTED`) a solicitação sem aprovação de um `ADMIN`.
- **Verificação:** revisão — Amizade sem escrita em produção. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 3 e 2b)
- **Implementa:** `DIR-DOM-033`

### [DIR-DB-038] Bloqueio unilateral por flag booleana em `FriendshipEdge`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`
- **Invariante:** O bloqueio é registrado por uma flag booleana na `FriendshipEdge` de quem aplicou o bloqueio (removendo `BLOCKED` de `FriendshipStatus`), preservando o `status` compartilhado e permitindo bloqueio independente em cada ponta.
- **Gatilho (WHEN):** Ao bloquear ou desbloquear outra `Party` em um `Friendship`.
- **Ação obrigatória (THEN):** Atualizar apenas a flag booleana de bloqueio na `FriendshipEdge` pertencente à `Party` que bloqueou, mantendo `Friendship.status` restrito a `PENDING`, `ACCEPTED` ou `DECLINED`.
- **Antipadrão (NEVER):** Usar `FriendshipStatus.BLOCKED` como estado compartilhado que exponha o bloqueio à outra ponta ou sobrescrever `FriendshipEdge.direction` para indicar o bloqueador.
- **Verificação:** revisão — Amizade sem escrita em produção. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 4 e 1b)
- **Implementa:** `DIR-DOM-034`

### [DIR-DB-039] Pré-requisito de `Friendship` ativo e desbloqueado para convites e `CLAIM_OPENING`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`, `ContextMember`, `Entry`, `EntryType`
- **Invariante:** Convites de `FinancialContext` e novos lançamentos `CLAIM_OPENING` entre duas `Parties` exigem `Friendship` com `status = ACCEPTED` e ambas as `FriendshipEdge` desbloqueadas; se qualquer ponta estiver bloqueada, a gravação deve ser rejeitada.
- **Gatilho (WHEN):** Ao criar convite de `ContextMember` ou abrir cobrança/rateio (`EntryType.CLAIM_OPENING`) entre usuários.
- **Ação obrigatória (THEN):** Validar que existe `Friendship` com `status = ACCEPTED` e nenhuma das duas `FriendshipEdge` marcada como bloqueada antes de persistir.
- **Antipadrão (NEVER):** Persistir `CLAIM_OPENING` ou convite de contexto quando não houver amizade aceita ou quando qualquer uma das duas edges estiver bloqueada (não fingir sucesso gravando só um lado no razão).
- **Verificação:** revisão — Convites e `CLAIM_OPENING` sem escrita em produção. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 6 e 4b)
- **Implementa:** `DIR-DOM-035`

### [DIR-DB-040] Obrigação como estado derivado para `PAYABLE`, `RECEIVABLE` e `INSTALLMENT`

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `Movement`, `Entry`
- **Invariante:** Estendendo `DIR-DB-020`, toda obrigação ou direito (`PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`) — recorrente ou pontual — é um estado derivado (sem tabela física de faturas/parcelas/obrigações; views SQL derivadas como `vw_installment_summary` são permitidas), calculado pela agregação de `Movements` cuja `Entry.competanceDate` cai na janela definida pela `CycleRule` do `Agreement` vinculado ao `Balance`.
- **Gatilho (WHEN):** Ao modelar persistência ou consultar obrigações/ciclos de contas `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`.
- **Ação obrigatória (THEN):** Vincular a conta a um `Agreement` com `CycleRule` e derivar o estado financeiro de cada ciclo exclusivamente a partir de `Movements` e `Entry.competanceDate`.
- **Antipadrão (NEVER):** Criar tabela física para armazenar parcelas/faturas/obrigações de `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`, ou manter conta de obrigação sem `Agreement` atrelado.
- **Verificação:** check:db + teste — `DIR-DB-040/commitment-has-agreement`; leitura em `installment-summary.view.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-020`

### [DIR-DB-041] Ancoragem de `competanceDate` em `SETTLEMENT` na janela do ciclo pago

- **Escopo:** `Entry`, `EntryType`, `CycleRule`
- **Invariante:** Em complemento à `DIR-DB-030`, todo lançamento `SETTLEMENT` que liquida um ciclo (inclusive parcelas de `INSTALLMENT` mês a mês, conforme `DIR-DB-022`) registra em `dueDate` a data efetiva do pagamento/recebimento no caixa e mantém `competanceDate` obrigatoriamente dentro da janela `[start_date, end_date]` do ciclo alvo, independentemente de atraso ou adiantamento.
- **Gatilho (WHEN):** Ao registrar uma `Entry` com `type = SETTLEMENT` para liquidar um ciclo.
- **Ação obrigatória (THEN):** Preencher `dueDate` com a data real da movimentação na carteira e ancorar `competanceDate` dentro da janela de competência do ciclo liquidado para que a soma algébrica do ciclo chegue a zero.
- **Antipadrão (NEVER):** Definir `competanceDate = dueDate` em `SETTLEMENT` pago fora da janela do ciclo alvo (atrasado ou adiantado), deslocando a liquidação para outro ciclo.
- **Verificação:** revisão — `SETTLEMENT` sem escrita em produção (seed e views). Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada (dia exato de ancoragem dentro da janela não fixado)
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-024`

### [DIR-DB-042] Ciclo único para contratos `CycleFrequency.ONCE`

- **Escopo:** `Agreement`, `CycleRule`, `CycleFrequency`
- **Invariante:** Em complemento à `DIR-DB-014`, todo `Agreement` com `frequency = ONCE` (obrigações pontuais, como cobranças de rateio ou empréstimos avulsos) gera exatamente 1 ciclo no motor.
- **Gatilho (WHEN):** Ao projetar ou listar ciclos de um `Agreement` com `frequency = ONCE`.
- **Ação obrigatória (THEN):** Limitar a geração de janelas a exatamente 1 ciclo para contratos `ONCE`.
- **Antipadrão (NEVER):** Projetar ciclos subsequentes ou recorrentes para `Agreement` com `frequency = ONCE`.
- **Verificação:** teste — `recurrences/infra/repositories/recurrence-prisma.queries.spec.ts` (exclusão de `ONCE`); falta spec do motor gerando 1 ciclo. Estado: parcial (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-014`

### [DIR-DB-043] Unidade atômica de 6 contas e estrutura de `parentId` em cobranças

- **Escopo:** `Balance`, `BalanceType`, `EntryType`
- **Invariante:** Cada nó de cobrança inter-contextos (_Claim_) conecta exatamente 6 contas (`RECEIVABLE`, `CATEGORY_C` e `WALLET_C` no credor; `PAYABLE`, `CATEGORY_D` e `WALLET_D` no devedor) e delega o vínculo orçamentário e de cascata a `Balance.parentId` (conforme exceção da `DIR-DB-010`): `RECEIVABLE` raiz nasce com `parentId = CATEGORY_C`; `RECEIVABLE` de repasse nasce com `parentId = PAYABLE_PAI` (no mesmo contexto do intermediário, podendo permanecer temporariamente sem ancestral `CATEGORY` caso o `PAYABLE_PAI` ainda esteja pendente de aceite); e `PAYABLE` do devedor nasce com `parentId = NULL` (pendente de aceite) até receber `parentId = CATEGORY_D` no aceite.
- **Gatilho (WHEN):** Ao criar contas de cobrança raiz ou em cascata (`CLAIM_OPENING`) e ao processar o aceite pelo devedor.
- **Ação obrigatória (THEN):** Estruturar a hierarquia exclusivamente via `Balance.parentId` conforme o papel do nó (raiz, intermediário ou devedor), sem criar movimentos nulos ($\pm x$) de roteamento no ledger.
- **Antipadrão (NEVER):** Inserir movimentos fantasmas/soma zero no ledger para rotear cobranças ou vincular `RECEIVABLE` de repasse diretamente à categoria ignorando o `PAYABLE_PAI`.
- **Verificação:** revisão — Cobranças sem escrita em produção; virar `check:db` quando houver. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)
- **Implementa:** `DIR-DOM-030`

### [DIR-DB-044] Movimentos e mutação estrutural por etapa do ciclo de cobrança

- **Escopo:** `Entry`, `EntryType`, `Movement`, `Balance`
- **Invariante:** Em complemento às `DIR-DB-027` e `DIR-DB-032`, o ciclo de vida de uma cobrança segue 4 etapas padronizadas:
  1. `CLAIM_OPENING`: debita `PAYABLE` ($-x$) e credita `RECEIVABLE` ($+x$), mantendo intacta a `Entry` da compra original.
  2. Aceite pelo devedor: executa exclusivamente a mutação estrutural `UPDATE Balance SET parentId = :categoryDId WHERE id = :payableId`, sem gerar `Entry` ou `Movement` no ledger.
  3. `CLAIM_PAYMENT`: debita `WALLET_D` ($-x$) e credita `PAYABLE` ($+x$), zerando a obrigação local do devedor enquanto `RECEIVABLE` permanece em aberto.
  4. `CLAIM_RECEIPT`: debita `RECEIVABLE` ($-x$) e credita `WALLET_C` ($+x$), disparando a migração orçamentária bilateral (ver `DIR-DB-047`).
- **Gatilho (WHEN):** Ao abrir, aceitar, pagar ou confirmar o recebimento de uma cobrança inter-contextos.
- **Ação obrigatória (THEN):** Emitir exatamente os pares de `Movements` previstos em cada etapa e restringir o aceite à atualização de `Balance.parentId`.
- **Antipadrão (NEVER):** Gerar lançamento contábil fantasma no aceite, liquidar `RECEIVABLE` já no `CLAIM_PAYMENT`, ou vincular rateios diretamente em `Entry` `DIRECT`/`SETTLEMENT` de origem.
- **Verificação:** revisão — Cobranças sem escrita em produção; virar `check:db` quando houver. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)
- **Implementa:** `DIR-DOM-030`, `DIR-DOM-040`

---

## Semântica do motor

### [DIR-DB-045] Polaridade e classificação das pernas de um ciclo (`recognized`, `paid`, `transferred` e `remaining`)

- **Escopo:** `Movement`, `Entry`, `EntryType`, `BalanceType`
- **Invariante:** O saldo em aberto de um ciclo (`remaining`) é sempre a soma algébrica de todos os seus `Movements`, independente de `Entry.type`. Para o detalhamento, define-se o sentido normalizado da perna como $m' = \text{amount} \times \text{polaridade}$, com polaridade $-1$ para `PAYABLE`/`CREDIT`/`INSTALLMENT` e $+1$ para `RECEIVABLE`:
  - `recognized`: soma de `DIRECT`, `ACCRUAL` e `ADJUSTMENT`, mais todas as pernas com $m' > 0$ de `CLAIM_OPENING`, `TRANSFER`, `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`.
  - `paid`: soma das pernas com $m' < 0$ de `SETTLEMENT`, `CLAIM_PAYMENT` e `CLAIM_RECEIPT`.
  - `transferred`: soma das pernas com $m' < 0$ de `TRANSFER` e `CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao computar o resumo financeiro (`remaining`, `recognized`, `paid`, `transferred`) de qualquer ciclo na aplicação ou em views.
- **Ação obrigatória (THEN):** Calcular `remaining` sem filtro por `EntryType` e classificar cada perna combinando `EntryType` com o sinal de $m'$ conforme a polaridade do `BalanceType`.
- **Antipadrão (NEVER):** Filtrar `EntryType` no cálculo de `remaining` ou classificar pernas de `TRANSFER`/`CLAIM_OPENING` apenas pelo `EntryType` ignorando o sentido ($m' > 0$ vs. $m' < 0$).
- **Verificação:** teste — `installments/infra/repositories/installment-summary.cycle-parity.spec.ts`, `cycles/infra/repositories/cycle-prisma.queries.spec.ts`. Estado: parcial (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)
- **Implementa:** `DIR-DOM-036`

### [DIR-DB-046] Status derivado de ciclo (`PAID` vs. `TRANSFERRED`)

- **Escopo:** `EntryType`, `BalanceType`
- **Invariante:** Quando um ciclo é baixado, seu status derivado é:
  - `PAID`: quando a redução ocorre por liquidação efetiva de caixa (`paid`, via `WALLET` em `SETTLEMENT`, `CLAIM_PAYMENT` ou `CLAIM_RECEIPT`), satisfazendo `total_amount > 0 AND paid_amount >= total_amount`, ou quando o ciclo é `TRANSFERRED` e todo ciclo de destino está com `remaining_amount = 0`;
  - `TRANSFERRED`: quando a baixa ocorre por transferência da obrigação para outra conta ou cobrança (`transferred`, via `TRANSFER` de `INSTALLMENT` para `CREDIT` conforme `DIR-DB-022`/`DIR-DB-026`, ou via `CLAIM_OPENING`), satisfazendo `transferred_amount > 0 AND remaining_amount = 0 AND paid_amount < total_amount`, enquanto a dívida estiver em aberto no destino;
  - `OVERDUE`: além do caso próprio (restante > 0 e vencido), quando o ciclo é `TRANSFERRED` e algum ciclo de destino está `OVERDUE`.
    O ciclo de destino é a janela da conta que recebeu a perna da mesma `Entry`, no mesmo `contextId`, pela competência. Destino sem janela resolvida (sem `Agreement`, ou em outro contexto) mantém `TRANSFERRED`. `paid_amount` e `transferred_amount` nunca mudam por causa do destino.
    Para os demais status do ciclo (`PROJECTED`, `OVERDUE`, `PARTIAL`, `PENDING`, `OPEN`, `SETTLED`, `UNRECORDED`) e sua ordem de precedência, ver `modules/cycles/infra/repositories/cycle-status-sql.registry.ts`.
- **Gatilho (WHEN):** Ao derivar o status de um ciclo nas queries, views ou camada de serviço.
- **Ação obrigatória (THEN):** Distinguir baixas em `paid` (`PAID`) de baixas em `transferred` (`TRANSFERRED`), usando a classificação da `DIR-DB-045`, as condições canônicas de `modules/cycles/infra/repositories/cycle-status-sql.registry.ts` e, para o ciclo transferido, `CycleTransferStatusPolicy` (aplicada por `CycleAggregationPrismaFetcher`).
- **Antipadrão (NEVER):** Marcar como `PAID` um ciclo cuja dívida foi transferida e ainda não foi quitada no destino; resolver a situação do destino no mapper ou na tela de um contexto.
- **Verificação:** teste — `cycles/infra/repositories/cycle-prisma.queries.spec.ts`, `cycles/application/services/cycle-transfer-status.policy.spec.ts`. Estado: parcial (mapa em `.agents/backlog/tooling.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`), `db.md` (Fora do escopo — Bloco 5)
- **Implementa:** `DIR-DOM-037` (correspondência: Projetado=`PROJECTED`, Pago=`PAID`, Transferido=`TRANSFERRED`, Atrasado=`OVERDUE`, Parcial=`PARTIAL`, Pendente=`PENDING`, Aberto=`OPEN`, Quitado=`SETTLED`, Não registrado=`UNRECORDED`)

### [DIR-DB-047] Equalização orçamentária via navegação recursiva em `Balance.parentId` no `CLAIM_RECEIPT`

- **Escopo:** `Balance`, `BalanceType`, `EntryType`
- **Invariante:** No processamento de `CLAIM_RECEIPT`, a migração orçamentária bilateral resolve origem e destino subindo a árvore de `Balance.parentId` (conforme `DIR-DB-010` e `DIR-DB-043`): onera a `CATEGORY_D` alcançada a partir de `PAYABLE.parentId` e alivia a `CATEGORY` de origem alcançada a partir de `RECEIVABLE.parentId` (pai imediato no nó raiz; `RECEIVABLE -> PAYABLE -> CATEGORY` em nós intermediários), equalizando automaticamente a categoria de passagem em cascatas.
- **Limitação atual:** `vw_entry_category` sobe apenas 2 níveis (sem `WITH RECURSIVE`), `modules/claims` ainda não existe e `prisma/seed/modules/claims.ts` (Árvore 2) aponta `reliefCategory` direto para o credor raiz — ver `.agents/backlog/decisions.md`.
- **Gatilho (WHEN):** Ao executar ou apurar o impacto orçamentário (DRE) de um `CLAIM_RECEIPT`.
- **Ação obrigatória (THEN):** Resolver as categorias de oneração e alívio navegando recursivamente por `Balance.parentId` até o primeiro ancestral com `balanceType = CATEGORY`.
- **Antipadrão (NEVER):** Exigir movimentos artificiais de soma zero no ledger para equalizar intermediários ou assumir que `RECEIVABLE.parentId` aponta sempre diretamente para `CATEGORY`.
- **Verificação:** revisão — Cobranças sem escrita em produção; virar `check:db` quando houver. Estado: revisão (mapa em `.agents/backlog/tooling.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`), `db.md` (Fora do escopo — Bloco 5)
- **Implementa:** `DIR-DOM-031`

### [DIR-DB-048] Reclassificação de categoria in place restrita a pernas `CATEGORY`

- **Escopo:** `Movement`, `Entry`, `Balance`, `BalanceType`
- **Invariante:** Única exceção à imutabilidade de `DIR-DB-029`: trocar a categoria de um compromisso pode reapontar `Movement.balanceId` **apenas** das pernas `CATEGORY` de `Entry` `ACCRUAL` não estornadas (`reversesEntryId IS NULL` e sem `REVERSAL` apontando para ela), junto com o novo `Balance.parentId` do compromisso.
- **Gatilho (WHEN):** Ao implementar troca de categoria de `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`.
- **Ação obrigatória (THEN):** Restringir o `updateMany` a `balance.balanceType = CATEGORY`, `entry.type = ACCRUAL` e entradas ativas, limitado às `Entries` selecionadas.
- **Antipadrão (NEVER):** Reapontar pernas de `WALLET`, `CREDIT`, `RESERVE` ou de compromisso in place; usar este atalho para trocar cartão, conta ou valor (exigem `REVERSAL` + nova `Entry`).
- **Verificação:** teste — `installment-prisma.repository.spec.ts` e `change-installment-category.use-case.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** pendente de confirmação
- **Origem:** Armadilha de `.agents/workflows/connect-mock-to-backend.md` (promovida a regra)
- **Implementa:** `DIR-DOM-039`

### [DIR-DB-049] Leituras de saldo, ciclo e fatura ignoram estornos e estornados

- **Escopo:** `Entry`, `Movement`, views `vw_*`, queries de `cycles`/`cards`/`installments`
- **Invariante:** Toda apuração de ciclo, fatura ou resumo de compromisso considera apenas `Entries` ativas: `reversesEntryId IS NULL` **e** `NOT EXISTS` de `REVERSAL` apontando para a `Entry`.
- **Gatilho (WHEN):** Ao escrever query, view ou mapper que agregue `Movements` por ciclo/fatura, ou ao gravar no razão algo que esses consumidores vão ler.
- **Ação obrigatória (THEN):** Aplicar os dois filtros juntos e conferir que a nova escrita é coerente com eles (o estorno deve tirar o par original+estorno da apuração).
- **Antipadrão (NEVER):** Aplicar só um dos filtros; gravar no razão sem conferir como as views existentes vão enxergar o lançamento.
- **Verificação:** teste — `installment-summary.view.spec.ts`, `wallet-prisma.queries.spec.ts`, `statement-item.mappers.spec.ts`. Estado: ativo (mapa em `.agents/backlog/tooling.md`).
- **Status:** confirmada (no código)
- **Origem:** Armadilha de `.agents/workflows/connect-mock-to-backend.md` (promovida a regra)
- **Implementa:** `DIR-DOM-027`

---

## Fora do escopo do banco

Itens que tinham regra de outro nível foram promovidos: apresentação de sinais → `DIR-UX-010`; ocultação de contas removidas → `DIR-UX-008`; autorização por contexto e papel → `DIR-DOM-006`; privacidade do bloqueio → `DIR-DOM-034`. Restam decisões futuras de aplicação:

- **Restrições por e-mail não verificado (`Auth.emailVerifiedAt`)** (_Pergunta 19_): não bloquear uso básico no MVP (ou restringir apenas convites/compartilhamento) enquanto `emailVerifiedAt IS NULL`.
- **Orquestração de upload em duas etapas e limpeza periódica de `Attachment`** (_Pergunta 25_): geração de URL pré-assinada, callback de confirmação e job de expiração de registros `PENDING` antigos usando o índice `(status, createdAt)`.
- **Deduplicação/vínculo automático via `Party.documentNumber`** (_Pergunta 18_): fluxo futuro de aplicação para a etapa de social e gerência de dependentes.
