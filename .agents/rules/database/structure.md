# Banco de Dados: estrutura e relacionamentos

Nível: **como gravar e apurar** (schema e ledger). O fato de negócio que cada regra garante está em `business/domain.md`, apontado por `Implementa:`; em caso de dúvida sobre o *porquê*, leia só a `DIR-DOM` citada.

Entidades e relações do schema.

## [DIR-DB-001] Desacoplamento entre `Party` e `Auth`

- **Escopo:** `Party`, `Auth`
- **Invariante:** Toda credencial `Auth` pertence a uma `Party`, mas uma `Party` pode existir sem `Auth` (contrapartes, dependentes e contatos externos).
- **Gatilho (WHEN):** Ao cadastrar uma pessoa/entidade externa ou um usuário autenticável.
- **Ação obrigatória (THEN):** Criar `Auth` apenas para `Party` que realiza login no sistema.
- **Antipadrão (NEVER):** Exigir registro em `Auth` para criar ou referenciar uma `Party`.
- **Verificação:** schema — `Auth.partyId` é FK única e `Party.auth` é opcional no schema Prisma. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 1
- **Implementa:** `DIR-DOM-001`

## [DIR-DB-002] Gestão de dependentes via `ContextMember`

- **Escopo:** `Party`, `ContextMember`, `ContextMemberRole`
- **Invariante:** A gestão de dependentes fica restrita ao nível de permissão no espaço financeiro (`ContextMemberRole.DEPENDENT` sob gestão de um membro `ADMIN`), dispensando amarrações genealógicas ou guardião legal rígido em `Party` (inclusive permitindo que `Party` com `Auth` seja gerenciada em um contexto).
- **Gatilho (WHEN):** Ao modelar ou gerenciar dependentes e usuários monitorados.
- **Ação obrigatória (THEN):** Representar a gestão via `ContextMember` (`ADMIN` e `DEPENDENT`) no `FinancialContext`, sem exigir vínculo rígido em `Party.managedByPartyId`.
- **Antipadrão (NEVER):** Exigir amarração genealógica/guardião legal rígido no cadastro de `Party` ou proibir que uma `Party` com `Auth` seja gerenciada via contexto.
- **Verificação:** revisão — Permissões de dependente dependem de regra de papel ainda sem implementação. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 17, Alinhamento arquitetural (item 2)
- **Implementa:** `DIR-DOM-003`

## [DIR-DB-007] Categorias contábeis modeladas como `Balance`

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** Toda categoria contábil é representada por um registro em `Balance` com `balanceType = CATEGORY`.
- **Gatilho (WHEN):** Ao criar ou consultar categorias orçamentárias/DRE.
- **Ação obrigatória (THEN):** Persistir categorias na tabela `Balance` com `balanceType = CATEGORY`.
- **Antipadrão (NEVER):** Criar tabela separada de categorias fora do plano de contas de `Balance`.
- **Verificação:** revisão — Definição de modelagem (categoria = `Balance` `CATEGORY`). Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 2
- **Implementa:** `DIR-DOM-007`

## [DIR-DB-009] Contas patrimoniais sempre como nós raiz

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** `Balance` com `balanceType` em (`WALLET`, `CREDIT`, `RESERVE`) deve sempre ter `parentId IS NULL`.
- **Gatilho (WHEN):** Ao criar ou atualizar `Balance` dos tipos `WALLET`, `CREDIT` ou `RESERVE`.
- **Ação obrigatória (THEN):** Manter `parentId = NULL` para esses tipos de conta.
- **Antipadrão (NEVER):** Aninhar `WALLET`, `CREDIT` ou `RESERVE` como filha de outro `Balance`.
- **Verificação:** check:db — `DIR-DB-009/patrimonial-is-root`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Pergunta 3
- **Implementa:** `DIR-DOM-008`

## [DIR-DB-010] Herança recursiva de categoria via `parentId`

- **Escopo:** `Balance`, `BalanceType`
- **Invariante:** Contas de obrigação, amortização ou repasse (`PAYABLE`, `RECEIVABLE`, `INSTALLMENT`) mantêm a hierarquia pura em `Balance.parentId` (sem colunas relacionais adicionais) e herdam sua classificação orçamentária (DRE) do primeiro ancestral na árvore cujo `balanceType = CATEGORY`. **Repasse:** um `PAYABLE` ou `RECEIVABLE` que só repassa valores para a contraparte de sentido oposto tem `parentId` apontando para essa contraparte (`RECEIVABLE → PAYABLE` ou `PAYABLE → RECEIVABLE`), nunca para `CATEGORY`; da dupla, um aponta para `CATEGORY` e o outro para a contraparte, e repasses podem se encadear. **Exceção:** um `PAYABLE` originado por `CLAIM_OPENING` pode permanecer temporariamente com `parentId IS NULL` enquanto aguarda aceite do devedor (`DIR-DB-043`) — e, por consequência, o repasse cujo `parentId` aponta para ele também permanece temporariamente sem ancestral `CATEGORY` até o aceite. **Categoria opcional (`DEC-039`):** um `PAYABLE` ou `RECEIVABLE` próprio fica com `parentId IS NULL` enquanto não tem lançamento que valha (a dispensa de ciclo, `DIR-DB-028`, não conta: não há valor a classificar); o primeiro `ACCRUAL` exige a categoria e a grava em `parentId` na mesma transação. O `INSTALLMENT` mês a mês segue o mesmo (`DEC-045`); em fatura, continua exigindo, porque nasce lançado.
- **Gatilho (WHEN):** Ao criar contas `PAYABLE`, `RECEIVABLE` ou `INSTALLMENT` (inclusive em repasses encadeados), ao aceitar uma cobrança ou ao resolver a categoria orçamentária de uma conta.
- **Ação obrigatória (THEN):** Apontar `parentId` para a subcategoria `CATEGORY` ou, em repasse, para a contraparte de sentido oposto, garantindo que a subida recursiva em `parentId` alcance um ancestral `CATEGORY` — admitindo ausência temporária de ancestral `CATEGORY` exclusivamente para a conta sem lançamento que valha, para `PAYABLE` de `CLAIM_OPENING` pendente de aceite e para o repasse vinculado a ele.
- **Antipadrão (NEVER):** Adicionar novas colunas relacionais de categoria em `Balance`, apontar repasse diretamente para `CATEGORY`, criar `INSTALLMENT` em fatura sem ancestral `CATEGORY`, lançar em `RECEIVABLE`, `PAYABLE` local ou `INSTALLMENT` sem ele, criar uma `CATEGORY` de sistema para o lugar vazio, ou manter `parentId = NULL` em `PAYABLE` de cobrança após o aceite.
- **Verificação:** check:db — `DIR-DB-010/commitment-has-category-ancestor` (só contas com lançamento que valha; exclui cobrança à espera de aceite) e `DIR-DB-010/accrual-has-category`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 2, Bloco 5, Alinhamento arquitetural (item 3), Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)
- **Implementa:** `DIR-DOM-009`

## [DIR-DB-020] Faturas derivadas sem tabela física

- **Escopo:** `Movement`, `Entry`, `CycleRule`
- **Invariante:** O banco não possui tabela física de faturas; toda fatura é derivada dinamicamente agregando `Movements` filtrados por `competanceDate` dentro da janela definida pelas `CycleRules`.
- **Gatilho (WHEN):** Ao modelar persistência ou consultas de faturas de cartão.
- **Ação obrigatória (THEN):** Computar faturas a partir de `Movements`, `Entry.competanceDate` e `CycleRule`.
- **Antipadrão (NEVER):** Criar tabela física rígida para armazenar linhas/totais de fatura.
- **Verificação:** schema — Não existe tabela de fatura no schema; leitura em `domain/cycles/infra/repositories/cycle-prisma.queries.integration.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-019`

## [DIR-DB-021] Estrutura de despesas futuras recorrentes e obrigações pontuais

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `AgreementAmountEntry`
- **Invariante:** Despesas futuras recorrentes e obrigações pontuais utilizam `Balance` do tipo `PAYABLE`/`RECEIVABLE` com `Agreement`, `CycleRule` e `AgreementAmountEntry` (com `endsAt` preenchido quando houver prazo definido). A baixa de cada ciclo é um `SETTLEMENT` na `WALLET` ou, só em `PAYABLE`, um `TRANSFER` para o `CREDIT` (`CREDIT -v / PAYABLE +v`). O ciclo sem lançamento grava antes, na mesma transação, o `ACCRUAL` dele (`PAYABLE -v / CATEGORY +v`, invertido em `RECEIVABLE`). Criar a obrigação, recorrente ou pontual, não lança nada (`DEC-039`); parcelamentos (tanto em fatura quanto mês a mês) utilizam `BalanceType.INSTALLMENT` (`DIR-DB-022`).
- **Gatilho (WHEN):** Ao registrar uma despesa futura recorrente ou obrigação pontual fora de parcelamento.
- **Ação obrigatória (THEN):** Criar `Balance` (`PAYABLE`/`RECEIVABLE`) associado a `Agreement`, `CycleRule` e `AgreementAmountEntry`, preenchendo `endsAt` quando houver término planejado.
- **Antipadrão (NEVER):** Modelar despesas recorrentes ou obrigações pontuais como `INSTALLMENT`, ou modelar parcelamentos (fatura ou mês a mês) como `PAYABLE`/`RECEIVABLE`.
- **Verificação:** revisão — Estrutura de recorrências e obrigações. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-021`

## [DIR-DB-022] Estrutura de parcelamentos (`INSTALLMENT` em fatura e mês a mês)

- **Escopo:** `Balance`, `BalanceType`, `Agreement`, `CycleRule`, `Entry`, `EntryType`
- **Invariante:** Todo parcelamento (em fatura de cartão ou mês a mês) gera um `Balance` do tipo `INSTALLMENT` (filho de subcategoria `CATEGORY`; mês a mês, pode não ter pai até o primeiro lançamento, `DIR-DB-010`) e um `Agreement` mensal finito (`endsAt` na última parcela) com `CycleRule` e `AgreementAmountEntry`. O lançamento de uma parcela é um `ACCRUAL` (`INSTALLMENT -v / CATEGORY +v`, com `dueDate = competanceDate` na data civil original dela). Quando em fatura de cartão, as $N$ parcelas nascem lançadas, e cada uma gera também uma `Entry` de `TRANSFER` (`INSTALLMENT +v / CREDIT -v`, mesma `dueDate = competanceDate`), transferindo a dívida para a fatura do cartão (`DIR-DB-026`, `DIR-DB-046`). No parcelamento mês a mês (`DEC-045`), a criação não grava `Entry` nenhuma: as parcelas são os meses de `startsAt` a `endsAt`, cada uma com a soma dos `AgreementAmountEntry` vigentes na data original dela (soma zero é parcela cancelada), e, se há um `ACCRUAL` no mês, vale ele. O primeiro pagamento grava o `ACCRUAL` inteiro e a baixa na mesma transação, e a baixa é um `SETTLEMENT` na `WALLET` (`WALLET -v / INSTALLMENT +v`, ancorado na janela da parcela conforme `DIR-DB-041`).
- **Gatilho (WHEN):** Ao registrar uma compra parcelada em cartão de crédito (em fatura) ou um parcelamento mês a mês (boleto/carnê).
- **Ação obrigatória (THEN):** Criar `Balance` `INSTALLMENT` e `Agreement` mensal com `CycleRule` e, somente quando em fatura, as $N$ entradas `ACCRUAL` e os respectivos `TRANSFER` (`INSTALLMENT -> CREDIT`). Mudar valor ou quantidade de parcela mês a mês em aberto é mudar o contrato.
- **Antipadrão (NEVER):** Usar `SETTLEMENT` para transferir parcelas de `INSTALLMENT` para `CREDIT`, gravar `ACCRUAL` ou `SETTLEMENT` na criação do parcelamento mês a mês, procurar o valor da parcela pelo vencimento em vez da data original, liquidar parcelas em fatura diretamente na `WALLET` ou omitir o `Balance` `INSTALLMENT`.
- **Verificação:** check:db + teste — `DIR-DB-022/installment-under-subcategory`; escrita em `installment-prisma.repository.spec.ts`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada
- **Origem:** Bloco 4
- **Implementa:** `DIR-DOM-022`, `DIR-DOM-040`
- **Regra de baixa (`DEC-024`, `DIR-DB-050`):** o parcelamento em fatura grava, na mesma transação, a regra com o cartão a partir da 1ª parcela; o mês a mês grava a regra só quando há uma carteira escolhida, e ela é apenas a sugestão ao pagar cada parcela (`DEC-038`). Os `TRANSFER` antecipados materializam o destino vigente. O tipo é inferido do destino: `CREDIT` é em fatura; `WALLET` ou nenhum é mês a mês. **Alvo (migração de `installments`):** a view deixa de deduzir o cartão e o tipo da presença de `TRANSFER`.

## [DIR-DB-050] Regra de baixa: destino declarado da baixa de uma obrigação

- **Escopo:** `Agreement`, `Balance`, `SettlementRule` (tabela satélite de `Agreement`), `SettlementMode`
- **Invariante:** O destino padrão da baixa dos ciclos de uma obrigação (o cartão que paga um parcelamento ou uma recorrência, a conta a receber de um repasse ou de um reembolso) é declarado numa tabela satélite de `Agreement`: o dono é o `Agreement` (`agreementId`, que é o id do `Balance` da obrigação), o destino é um `Balance` (`destinationBalanceId`) e o modo é `AUTO` ou `MANUAL` (`DIR-DB-051`). A regra é versionada por `effectiveFrom` (`@@unique([agreementId, effectiveFrom])`), com versões imutáveis, como a `CycleRule` (`DIR-DB-018`).
  - **Intenção × fato.** A regra é intenção para os ciclos a partir de `effectiveFrom`; o razão continua sendo o fato de cada ciclo. Vêm da regra: o destino padrão, o cartão exibido de uma obrigação, o tipo de um parcelamento (em fatura quando o destino é `CREDIT`) e o padrão dos formulários. Vêm do razão, nunca da regra: restante, situação, pagos, transferidos e fatura fechada (`DIR-DB-045`, `DIR-DB-046`). Regra e razão podem divergir num ciclo (uma recorrência com cartão padrão paga em dinheiro naquele mês), e os dois estão certos.
  - **Materialização por tipo.** Parcelamento em fatura: mantém os $N$ `TRANSFER` antecipados (`DIR-DB-022`), e todo `TRANSFER` antecipado em aberto aponta para o destino vigente da regra. Parcelamento mês a mês e recorrência: sem antecipação; a regra é opcional e só deixa a conta marcada no pagamento, e o fato de cada ciclo é gravado quando o ciclo acontece.
  - **Entre contextos.** O destino só pode estar em outro contexto quando o dono é a conta a pagar do devedor e o destino é a conta a receber do credor. Por enquanto só o seed grava esse vínculo; onde ele mora na escrita pelo app segue em aberto (`DEC-024`, ponto b).
- **Gatilho (WHEN):** Ao criar uma obrigação com destino de baixa, trocar o cartão ou o destino de uma obrigação, ou ler qual é o cartão ou destino de uma obrigação.
- **Ação obrigatória (THEN):** Declarar e alterar o destino só pela regra, gravando uma versão nova, que vale dali em diante: versões com `effectiveFrom` posterior são intenção substituída e saem (`saveSettlementRule`). Uma parcela de fatura já paga adiantada continua no cartão antigo, e isso é fato do razão, não divergência. Na troca de cartão de um parcelamento, gravar a versão nova da regra e refazer os `TRANSFER` das parcelas em aberto (estorno e novo `TRANSFER`, `DIR-DB-029`) na mesma transação.
- **Antipadrão (NEVER):** Guardar o destino em coluna ou autorreferência de `Balance` (`Balance.parentId` já tem dois sentidos, `DIR-DB-010` e `DIR-DB-043`); criar a regra como satélite de `Balance` (aceitaria regra em carteira ou categoria); deduzir o cartão ou o tipo de um parcelamento dos `TRANSFER`; ler a regra para calcular estado passado ou o razão para descobrir o destino padrão; alterar a regra sem refazer os `TRANSFER` em aberto, ou o contrário; gravar previsão de ciclos futuros (`Entry` ou `Movement` de previsão, ou `EntryType` novo) para mostrá-los numa fatura: a projeção é calculada na leitura.
- **Por quê:** Recorrências com cartão padrão, repasse e reembolso automáticos não cabem no vínculo por `TRANSFER` antecipado, que só existe nos parcelamentos. Uma regra declarada atende a todos, no padrão do projeto (regra declarativa mais derivação, `DIR-DB-018` a `DIR-DB-020`). A redundância que sobra nos parcelamentos (regra e `TRANSFER` futuros apontando para o mesmo cartão) é assumida e vigiada pela invariante e pela escrita atômica.
- **Verificação:** schema + check:db + teste — unicidade de `agreementId` + `effectiveFrom`; `DIR-DB-050/installment-transfer-matches-rule` e `DIR-DB-003/settlement-rule-single-context`. Estado: ativo (mapa em `.agents/rules/verification.md`).
- **Status:** confirmada (escrita implementada em parcelamentos, recorrências e pontuais; a view de parcelamentos e o vínculo entre contextos pendentes)
- **Origem:** `DEC-024` (12/2026)

## [DIR-DB-043] Unidade atômica de 6 contas e estrutura de `parentId` em cobranças

- **Escopo:** `Balance`, `BalanceType`, `EntryType`
- **Invariante:** Cada nó de cobrança inter-contextos (_Claim_) conecta exatamente 6 contas (`RECEIVABLE`, `CATEGORY_C` e `WALLET_C` no credor; `PAYABLE`, `CATEGORY_D` e `WALLET_D` no devedor) e delega o vínculo orçamentário e de cascata a `Balance.parentId` (conforme exceção da `DIR-DB-010`): `RECEIVABLE` raiz nasce com `parentId = CATEGORY_C`; `RECEIVABLE` de repasse nasce com `parentId = PAYABLE_PAI` (no mesmo contexto do intermediário, podendo permanecer temporariamente sem ancestral `CATEGORY` caso o `PAYABLE_PAI` ainda esteja pendente de aceite); e `PAYABLE` do devedor nasce com `parentId = NULL` (pendente de aceite) até receber `parentId = CATEGORY_D` no aceite.
- **Gatilho (WHEN):** Ao criar contas de cobrança raiz ou em cascata (`CLAIM_OPENING`) e ao processar o aceite pelo devedor.
- **Ação obrigatória (THEN):** Estruturar a hierarquia exclusivamente via `Balance.parentId` conforme o papel do nó (raiz, intermediário ou devedor), sem criar movimentos nulos ($\pm x$) de roteamento no ledger.
- **Antipadrão (NEVER):** Inserir movimentos fantasmas/soma zero no ledger para rotear cobranças ou vincular `RECEIVABLE` de repasse diretamente à categoria ignorando o `PAYABLE_PAI`.
- **Verificação:** revisão — Cobranças sem escrita em produção; virar `check:db` quando houver. Estado: revisão (mapa em `.agents/rules/verification.md`).
- **Status:** pendente de confirmação
- **Origem:** Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)
- **Implementa:** `DIR-DOM-030`
