# Banco de Dados: integridade e invariantes

Nível: **como gravar e apurar**. Fatos de negócio em `business/domain.md`.

Condições que todo dado gravado precisa satisfazer.

## [DIR-DB-005] Governança mínima de `FinancialContext` (`OWNER` ou `ADMIN`)

- **Escopo:** `FinancialContext`, `ContextMember`, `ContextMemberRole`, `ContextMemberStatus`
- **Invariante:** Todo `FinancialContext` deve conter obrigatoriamente pelo menos um `ContextMember` ativo (`status = ACTIVE`) com privilégio de gestão (`role` em `OWNER` ou `ADMIN`), acomodando espaços individuais, grupos e espaços de dependentes.
- **Gatilho (WHEN):** Ao criar, atualizar `role`, remover ou alterar `status` de um `ContextMember`.
- **Ação obrigatória (THEN):** Garantir que sempre permaneça ao menos um membro ativo com `role = OWNER` ou `role = ADMIN` no contexto.
- **Antipadrão (NEVER):** Excluir, inativar ou rebaixar o último membro ativo com privilégios de gestão (`OWNER` ou `ADMIN`) de um `FinancialContext`.
- **Verificação:** check:db — `DIR-DB-005/context-has-manager`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 21, Alinhamento arquitetural (item 2)
- **Implementa:** `DIR-DOM-004`

## [DIR-DB-008] Lançamentos em categorias restritos a nós folha

- **Escopo:** `Balance`, `BalanceType`, `Movement`
- **Invariante:** Todo `Movement` que aponta para um `Balance` com `balanceType = CATEGORY` deve referenciar uma subcategoria (`parentId IS NOT NULL`).
- **Gatilho (WHEN):** Ao inserir `Movement` em conta do tipo `CATEGORY`.
- **Ação obrigatória (THEN):** Validar que a categoria alvo possui `parentId IS NOT NULL` (categorias raiz atuam apenas como agrupadores).
- **Antipadrão (NEVER):** Registrar `Movement` diretamente em uma categoria raiz (`balanceType = CATEGORY` e `parentId IS NULL`).
- **Verificação:** check:db — `DIR-DB-008/category-movement-on-leaf`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 2
- **Implementa:** `DIR-DOM-007`

## [DIR-DB-024] Invariante de circulação (soma zero para `type != ADJUSTMENT`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Para toda `Entry` com `type != ADJUSTMENT` (`DIRECT`, `TRANSFER`, `ACCRUAL`, `SETTLEMENT`, `CLAIM_*`, `REVERSAL`), deve haver obrigatoriamente $n \ge 2$ `Movements` e soma algébrica igual a zero ($\sum \text{Movement.amount} = 0$). **Exceção:** a `REVERSAL` de um `ADJUSTMENT` espelha a original (`DIR-DB-029`) e por isso também tem exatamente 1 `Movement`, sem soma zero própria.
- **Gatilho (WHEN):** Ao criar uma `Entry` com `type != ADJUSTMENT` e seus `Movements`.
- **Ação obrigatória (THEN):** Garantir ao menos 2 `Movements` vinculados ao `entryId` cuja soma de `amount` seja exatamente `0`.
- **Antipadrão (NEVER):** Persistir `Entry` de circulação (`type != ADJUSTMENT`) com menos de 2 `Movements` ou desbalanceada ($\sum \text{amount} \neq 0$).
- **Verificação:** check:db — `DIR-DB-024/entry-sums-zero`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 3, Alinhamento arquitetural (item 1)

## [DIR-DB-028] Invariante de conciliação unilateral (`EntryType.ADJUSTMENT`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** `Entry` com `type = ADJUSTMENT` é a única exceção unilateral do razão: deve conter exatamente 1 `Movement` ($n = 1$) apontando para a conta conciliada, com `amount` igual ao delta ($\Delta$) assinado necessário para que `SUM(amount)` alcance o saldo real apurado. `amount = 0` é reservado à **dispensa de ciclo**: `Movement` na própria conta `PAYABLE` ou `RECEIVABLE`, `competanceDate` no início do ciclo dispensado, `dueDate` no dia da dispensa e o motivo em `description`. Em conta `CREDIT`, o ajuste é sempre a parte não detalhada de uma fatura: `dueDate` e `competanceDate` num dia da janela dela, no máximo um ativo por janela, trocado por `REVERSAL` e novo ajuste (`domain/cycles/core/plan-invoice-amount.ts`).
- **Gatilho (WHEN):** Ao criar uma `Entry` com `type = ADJUSTMENT`.
- **Ação obrigatória (THEN):** Inserir exatamente 1 `Movement` na conta conciliada contendo o delta ($\Delta$) assinado da conciliação física.
- **Antipadrão (NEVER):** Criar categorias de ajuste, contas técnicas de patrimônio ou pernas fictícias para "fechar" um `ADJUSTMENT` em soma zero; gravar `ADJUSTMENT` com `amount = 0` fora da dispensa de ciclo.
- **Verificação:** check:db — `DIR-DB-028/adjustment-single-movement` e `DIR-DB-028/zero-adjustment-is-waiver`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 13, Alinhamento arquitetural (item 1)
- **Implementa:** `DIR-DOM-028`, `DIR-DOM-040`, `DIR-DOM-042`, `DIR-DOM-044`

## [DIR-DB-031] Preenchimento e nulabilidade de `Entry.competanceDate`

- **Escopo:** `Entry`
- **Invariante:** `Entry.competanceDate` só pode ser `NULL` em lançamentos sem competência orçamentária/de ciclo (ex.: `TRANSFER` entre carteiras); nos demais lançamentos deve ser preenchido, usando `competanceDate = dueDate` em transações à vista simples.
- **Gatilho (WHEN):** Ao criar uma `Entry`.
- **Ação obrigatória (THEN):** Preencher `competanceDate` (`= dueDate` quando à vista sem competência estendida) e deixar `NULL` apenas quando o lançamento não possuir competência de ciclo/orçamento.
- **Antipadrão (NEVER):** Deixar `competanceDate = NULL` em lançamentos com relevância orçamentária ou de ciclo.
- **Verificação:** check:db — `DIR-DB-031/competence-only-null-on-transfer`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 4, Pergunta 15
- **Implementa:** `DIR-DOM-023`

## [DIR-DB-036] Unicidade por par `{A, B}` e hard delete em `Friendship`

- **Escopo:** `Friendship`, `FriendshipEdge`
- **Invariante:** Pode existir no máximo um `Friendship` conectando o mesmo par de `Parties` `{A, B}`; desfazer amizade utiliza hard delete em `Friendship` (cascateando `FriendshipEdge` via `onDelete: Cascade`), sem soft delete.
- **Gatilho (WHEN):** Ao criar uma nova solicitação de `Friendship` ou ao desfazer uma amizade.
- **Ação obrigatória (THEN):** Verificar ausência de `Friendship` existente entre `{A, B}` antes de inserir e executar `DELETE` físico em `Friendship` ao desfazer o vínculo.
- **Antipadrão (NEVER):** Criar dois `Friendship` simultâneos para o mesmo par `{A, B}` ou manter soft delete (`deletedAt`/`removedAt`) em `Friendship`.
- **Verificação:** check:db — `DIR-DB-036/friendship-unique-pair` — pulada até BUG-003. Estado: pendente (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 2 e 3)
- **Implementa:** `DIR-DOM-032`

## [DIR-DB-039] Pré-requisito de `Friendship` ativo e desbloqueado para convites e `CLAIM_OPENING`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`, `ContextMember`, `Entry`, `EntryType`
- **Invariante:** Convites de `FinancialContext` e novos lançamentos `CLAIM_OPENING` entre duas `Parties` exigem `Friendship` com `status = ACCEPTED` e ambas as `FriendshipEdge` desbloqueadas; se qualquer ponta estiver bloqueada, a gravação deve ser rejeitada.
- **Gatilho (WHEN):** Ao criar convite de `ContextMember` ou abrir cobrança/rateio (`EntryType.CLAIM_OPENING`) entre usuários.
- **Ação obrigatória (THEN):** Validar que existe `Friendship` com `status = ACCEPTED` e nenhuma das duas `FriendshipEdge` marcada como bloqueada antes de persistir.
- **Antipadrão (NEVER):** Persistir `CLAIM_OPENING` ou convite de contexto quando não houver amizade aceita ou quando qualquer uma das duas edges estiver bloqueada (não fingir sucesso gravando só um lado no razão).
- **Verificação:** revisão — Convites e `CLAIM_OPENING` sem escrita em produção. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 6 e 4b)
- **Implementa:** `DIR-DOM-035`
