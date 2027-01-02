# Banco de Dados: ciclo de vida e temporalidade

Nível: **como gravar e apurar**. Fatos de negócio em `business/domain.md`.

Soft delete, append-only, versões imutáveis e mudanças de estado ao longo do tempo.

## [DIR-DB-006] Ciclo de vida e datas de `ContextMemberStatus`

- **Escopo:** `ContextMember`, `ContextMemberStatus`
- **Invariante:** `PENDING` exige `joinedAt IS NULL`, `ACTIVE` exige `joinedAt IS NOT NULL` e `REMOVED` exige `removedAt IS NOT NULL` (soft delete).
- **Gatilho (WHEN):** Ao convidar, aceitar ou remover um membro de um `FinancialContext`.
- **Ação obrigatória (THEN):** Criar convite com `status = PENDING` e `joinedAt = NULL`; no aceite atualizar para `ACTIVE` preenchendo `joinedAt`; na saída/remoção atualizar para `REMOVED` preenchendo `removedAt`.
- **Antipadrão (NEVER):** Deletar fisicamente o registro de `ContextMember` na remoção ou marcar `ACTIVE`/`REMOVED` sem preencher a data correspondente.
- **Verificação:** check:db — `DIR-DB-006/member-status-dates`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 22
- **Implementa:** `DIR-DOM-005`

## [DIR-DB-011] Soft delete de `Balance` via `removedAt`

- **Escopo:** `Balance`, `Movement`
- **Invariante:** Um `Balance` com `removedAt IS NOT NULL` não pode receber novos `Movements` e não deve ser excluído fisicamente, preservando histórico e filhos (`onDelete: Restrict`).
- **Gatilho (WHEN):** Ao remover um `Balance` ou ao criar um novo `Movement`.
- **Ação obrigatória (THEN):** Preencher `removedAt` na remoção e rejeitar criação de novos `Movements` em `Balance` com `removedAt IS NOT NULL`.
- **Antipadrão (NEVER):** Executar `DELETE` físico em `Balance` com histórico ou aceitar novos `Movements` em conta já marcada com `removedAt`.
- **Verificação:** check:db — `DIR-DB-011/no-movement-after-removal` (2 ocorrências do seed na allowlist). Estado: catraca (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 2
- **Implementa:** `DIR-DOM-010`

## [DIR-DB-018] Versionamento imutável de `CycleRule` via `effectiveFrom`

- **Escopo:** `CycleRule`
- **Invariante:** Alterações de dia de vencimento ou fechamento devem gerar uma nova `CycleRule` com `effectiveFrom` correspondente, preservando as regras anteriores para não reescrever ciclos/faturas passados.
- **Gatilho (WHEN):** Ao alterar datas de vencimento ou fechamento de um `Agreement`.
- **Ação obrigatória (THEN):** Inserir novo registro em `CycleRule` com `effectiveFrom` distinto (respeitando `@@unique([agreementId, effectiveFrom])`).
- **Antipadrão (NEVER):** Sobrescrever `dueDay`, `dueMonth`, `closingDay` ou `closingMonth` de uma `CycleRule` histórica já vigente em ciclos passados.
- **Verificação:** teste — Specs de ajuste de prazos: `installments/.../adjust-installment-deadlines.use-case.spec.ts`, `installment-prisma.repository.spec.ts`, `features/adjust-card-deadlines/.../adjust-card-deadlines.use-case.spec.ts`, `recurrences/.../adjust-recurrence-deadlines.use-case.spec.ts`. Estado: parcial (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 9
- **Implementa:** `DIR-DOM-017`

## [DIR-DB-029] Estorno append-only via `EntryType.REVERSAL`

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Toda `Entry` com `type = REVERSAL` deve preencher `reversesEntryId` (único por `Entry` estornada) e conter `Movements` espelhando os da `Entry` original com sinais invertidos, mantendo o razão append-only.
- **Gatilho (WHEN):** Ao estornar uma `Entry` existente.
- **Ação obrigatória (THEN):** Criar uma nova `Entry` do tipo `REVERSAL` apontando para `reversesEntryId` com os mesmos `balanceId` e `amount` invertidos (`-amount`).
- **Antipadrão (NEVER):** Alterar/deletar a `Entry` original para estorná-la ou criar mais de um `REVERSAL` para o mesmo `reversesEntryId`.
- **Verificação:** check:db + teste — `DIR-DB-029/reversal-links-original`, `DIR-DB-029/reversal-mirrors-original`; escrita em `installment-prisma.repository.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 14
- **Implementa:** `DIR-DOM-027` (exceção: `DIR-DB-048`; leitura: `DIR-DB-049`), `DIR-DOM-040`

## [DIR-DB-032] Imutabilidade da compra original em rateios (`CLAIM_OPENING`)

- **Escopo:** `Entry`, `EntryType`, `Movement`
- **Invariante:** Rateios de despesas inter-contextos nunca modificam a `Entry` da compra original no contexto de quem pagou; o vínculo de cobrança é criado por meio de nova `Entry` com `type = CLAIM_OPENING`.
- **Gatilho (WHEN):** Ao dividir/ratear uma compra já registrada entre contextos.
- **Ação obrigatória (THEN):** Preservar intacta a `Entry` original e registrar o rateio via `CLAIM_OPENING`.
- **Antipadrão (NEVER):** Editar valores ou `Movements` da compra original para refletir divisões posteriores.
- **Verificação:** revisão — Rateio sem escrita em produção. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 5
- **Implementa:** `DIR-DOM-029`

## [DIR-DB-034] Confirmação de upload em `Attachment`

- **Escopo:** `Attachment`, `AttachmentStatus`
- **Invariante:** Todo `Attachment` inicia com `status = PENDING` (`confirmedAt IS NULL`) e, ao transitar para `status = CONFIRMED`, deve ter `confirmedAt IS NOT NULL`.
- **Gatilho (WHEN):** Ao criar um registro de `Attachment` ou confirmar a conclusão do upload.
- **Ação obrigatória (THEN):** Criar como `PENDING` e preencher `confirmedAt` no momento da transição para `CONFIRMED`.
- **Antipadrão (NEVER):** Marcar `Attachment.status = CONFIRMED` com `confirmedAt = NULL`.
- **Verificação:** check:db — `DIR-DB-034/attachment-confirmation`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 25

## [DIR-DB-035] `Attachment` sem tipo e sem relação com `Entry`

- **Escopo:** `Attachment`
- **Invariante:** `Attachment` não guarda finalidade: os formatos e o tamanho aceitos são os mesmos para todo envio (`domain/storage/core/upload-rules.ts`) e quem usa o arquivo guarda a referência a ele (ex.: a foto de perfil). `Attachment` não possui relação com `Entry`.
- **Gatilho (WHEN):** Ao evoluir ou manter a modelagem de `Attachment`.
- **Ação obrigatória (THEN):** Manter `Attachment` sem campo de tipo ou finalidade e desacoplado de `Entry`. Todo lugar que passar a guardar a chave de um anexo entra em `findKeysInUse`, na `factory.ts` de `cleanup-stale-uploads`: a limpeza diária apaga o anexo confirmado há mais de um dia que ninguém usa.
- **Antipadrão (NEVER):** Criar chave estrangeira entre `Attachment` e `Entry`; recriar um enum de finalidade (`AttachmentPurpose`); guardar a chave de um anexo sem incluí-la em `findKeysInUse`.
- **Verificação:** schema — `Attachment` não tem relação com `Entry`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 26, Alinhamento arquitetural (item 5); campo de finalidade removido por decisão do dono em 01/01/2027
- **Implementa:** `DIR-DOM-038`

## [DIR-DB-037] `Friendship` com `Party` sem `Auth` nasce `PENDING`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`, `Party`, `Auth`
- **Invariante:** `FriendshipEdge` referencia `Party` (permitindo `Parties` sem `Auth`), e solicitações envolvendo uma `Party` sem `Auth` nascem com `status = PENDING` para aceite por um `ADMIN`/gestor.
- **Gatilho (WHEN):** Ao criar um `Friendship` cuja `Party` destino não possui `Auth`.
- **Ação obrigatória (THEN):** Criar o `Friendship` com `status = PENDING` aguardando aceite do `ADMIN`/gestor responsável.
- **Antipadrão (NEVER):** Proibir `Party` sem `Auth` em `FriendshipEdge` ou auto-aceitar (`ACCEPTED`) a solicitação sem aprovação de um `ADMIN`.
- **Verificação:** revisão — Amizade sem escrita em produção. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 3 e 2b)
- **Implementa:** `DIR-DOM-033`

## [DIR-DB-038] Bloqueio unilateral por flag booleana em `FriendshipEdge`

- **Escopo:** `Friendship`, `FriendshipEdge`, `FriendshipStatus`
- **Invariante:** O bloqueio é registrado por uma flag booleana na `FriendshipEdge` de quem aplicou o bloqueio (removendo `BLOCKED` de `FriendshipStatus`), preservando o `status` compartilhado e permitindo bloqueio independente em cada ponta.
- **Gatilho (WHEN):** Ao bloquear ou desbloquear outra `Party` em um `Friendship`.
- **Ação obrigatória (THEN):** Atualizar apenas a flag booleana de bloqueio na `FriendshipEdge` pertencente à `Party` que bloqueou, mantendo `Friendship.status` restrito a `PENDING`, `ACCEPTED` ou `DECLINED`.
- **Antipadrão (NEVER):** Usar `FriendshipStatus.BLOCKED` como estado compartilhado que exponha o bloqueio à outra ponta ou sobrescrever `FriendshipEdge.direction` para indicar o bloqueador.
- **Verificação:** revisão — Amizade sem escrita em produção. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Alinhamento de `Friendship` (perguntas 4 e 1b)
- **Implementa:** `DIR-DOM-034`

## [DIR-DB-044] Movimentos e mutação estrutural por etapa do ciclo de cobrança

- **Escopo:** `Entry`, `EntryType`, `Movement`, `Balance`
- **Invariante:** Em complemento às `DIR-DB-027` e `DIR-DB-032`, o ciclo de vida de uma cobrança segue 4 etapas padronizadas:
  1. `CLAIM_OPENING`: debita `PAYABLE` ($-x$) e credita `RECEIVABLE` ($+x$), mantendo intacta a `Entry` da compra original.
  2. Aceite pelo devedor: executa exclusivamente a mutação estrutural `UPDATE Balance SET parentId = :categoryDId WHERE id = :payableId`, sem gerar `Entry` ou `Movement` no ledger.
  3. `CLAIM_PAYMENT`: debita `WALLET_D` ($-x$) e credita `PAYABLE` ($+x$), zerando a obrigação local do devedor enquanto `RECEIVABLE` permanece em aberto.
  4. `CLAIM_RECEIPT`: debita `RECEIVABLE` ($-x$) e credita `WALLET_C` ($+x$), disparando a migração orçamentária bilateral (ver `DIR-DB-047`).
- **Gatilho (WHEN):** Ao abrir, aceitar, pagar ou confirmar o recebimento de uma cobrança inter-contextos.
- **Ação obrigatória (THEN):** Emitir exatamente os pares de `Movements` previstos em cada etapa e restringir o aceite à atualização de `Balance.parentId`.
- **Antipadrão (NEVER):** Gerar lançamento contábil fantasma no aceite, liquidar `RECEIVABLE` já no `CLAIM_PAYMENT`, ou vincular rateios diretamente em `Entry` `DIRECT`/`SETTLEMENT` de origem.
- **Verificação:** revisão — Cobranças sem escrita em produção; virar `check:db` quando houver. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)
- **Implementa:** `DIR-DOM-030`, `DIR-DOM-040`

## [DIR-DB-048] Reclassificação de categoria in place restrita a pernas `CATEGORY`

- **Escopo:** `Movement`, `Entry`, `Balance`, `BalanceType`
- **Invariante:** Única exceção à imutabilidade de `DIR-DB-029`: trocar a categoria de um compromisso pode reapontar `Movement.balanceId` **apenas** das pernas `CATEGORY` de `Entry` `ACCRUAL` não estornadas (`reversesEntryId IS NULL` e sem `REVERSAL` apontando para ela), junto com o novo `Balance.parentId` do compromisso.
- **Gatilho (WHEN):** Ao implementar troca de categoria de `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT`.
- **Ação obrigatória (THEN):** Restringir o `updateMany` a `balance.balanceType = CATEGORY`, `entry.type = ACCRUAL` e entradas ativas, limitado às `Entries` selecionadas.
- **Antipadrão (NEVER):** Reapontar pernas de `WALLET`, `CREDIT`, `RESERVE` ou de compromisso in place; usar este atalho para trocar cartão, conta ou valor (exigem `REVERSAL` + nova `Entry`).
- **Verificação:** teste — `installment-prisma.repository.spec.ts` e `change-installment-category.use-case.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** pendente de confirmação
- **Origem:** Armadilha de `.agents/workflows/connect-mock-to-backend.md` (promovida a regra)
- **Implementa:** `DIR-DOM-039`

## [DIR-DB-051] Vínculo automático de baixa (modo `AUTO` da regra de baixa)

- **Escopo:** regra de baixa (`DIR-DB-050`), `Entry`, `EntryType` (`TRANSFER`, `CLAIM_PAYMENT`, `CLAIM_RECEIPT`)
- **Invariante:** `AUTO` não é um pagamento: é o vínculo "quando um lado é pago, o outro também é".
  - **Mesmo contexto** (cartão padrão de um parcelamento ou de uma recorrência): o vínculo é derivado, sem escrita. O ciclo baixado por `TRANSFER` segue a `DIR-DB-046`: fica `TRANSFERRED` e passa a `PAID` quando o ciclo de destino zera.
  - **Entre contextos** (repasse, reembolso): o vínculo é uma escrita disparada por evento. Quando o devedor paga (`CLAIM_PAYMENT`, com evidência de caixa), a baixa do lado credor (`CLAIM_RECEIPT`) é gravada na mesma transação, cada lado com a própria `Entry` no próprio contexto.
  - **`MANUAL`:** nada é vinculado; o credor confirma o recebimento, como no fluxo atual (`DIR-DB-044`).
- **Gatilho (WHEN):** Ao gravar o pagamento de um ciclo ou de uma cobrança cuja regra de baixa está em `AUTO`.
- **Ação obrigatória (THEN):** No mesmo contexto, não gravar nada além do fato que já ocorre e deixar a derivação resolver. Entre contextos, gravar a baixa do credor na mesma transação do pagamento do devedor.
- **Antipadrão (NEVER):** Gravar baixa pela passagem do tempo (job, agendamento ou primeira leitura depois do vencimento); gravar automaticamente o pagamento do devedor; gravar uma `Entry` com `Movements` nos dois contextos; gravar `CLAIM_RECEIPT` em `AUTO` sem um `CLAIM_PAYMENT` real na mesma transação.
- **Por quê:** O vínculo automático só pode refletir um fato que aconteceu (um pagamento), nunca criar um. Assim o fluxo de caixa (`DIR-DB-030`) continua com evidência, e cada contexto continua dono dos próprios lançamentos.
- **Verificação:** a implementar com a regra de baixa: teste da derivação no mesmo contexto (`domain/cycles`) e teste de escrita do pagamento entre contextos (no redesenho de `operations`, `OPS-006`). Estado: pendente (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada (não implementada); o contexto em que mora a regra entre contextos está em aberto (`DEC-024`, ponto b)
- **Origem:** `DEC-024` (12/2026)
