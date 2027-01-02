# Diretrizes de Domínio (`FinanceTracker`)

Nível: **o que é verdade no negócio**, independente de implementação. Lido por viabilidade, design, contrato e por quem implementa uma regra `DIR-DB`/`DIR-ARQ`/`DIR-FE` que cite `Implementa: DIR-DOM-xxx`.

**Vocabulário proibido neste arquivo:** nomes de tabela, coluna, enum, tipo de lançamento técnico, arquivo ou função. Use os termos de produto abaixo. A correspondência com o schema fica na regra que implementa (`Implementada por`).

**Termos:** _espaço financeiro_ (livro de um usuário, grupo ou dependente) · _conta_ (carteira, cartão, reserva, categoria ou compromisso) · _compromisso_ (conta a pagar, conta a receber ou parcelamento) · _contrato_ (regra de recorrência de um compromisso ou cartão) · _ciclo_ (uma janela do contrato: parcela, fatura ou ocorrência) · _lançamento_ (registro de dinheiro que se move entre contas) · _competência_ (a qual ciclo/orçamento o lançamento pertence) · _data de caixa_ (quando o dinheiro efetivamente sai ou entra) · _repasse_ (conta a pagar ou a receber ligada à contraparte de sentido oposto, de quem herda a categoria).

---

## Pessoas e espaços

### [DIR-DOM-001] Pessoa existe sem login

- **Conceitos:** pessoa, login
- **Invariante:** Toda credencial de login pertence a uma pessoa, mas uma pessoa pode existir sem login (contrapartes, dependentes, contatos externos).
- **Gatilho (WHEN):** Ao cadastrar ou referenciar uma pessoa.
- **Ação obrigatória (THEN):** Permitir cadastrar e referenciar pessoas sem login; exigir login apenas de quem entra no sistema.
- **Antipadrão (NEVER):** Exigir login para cadastrar ou referenciar uma pessoa.
- **Implementada por:** `DIR-DB-001`
- **Status:** confirmada
- **Origem:** `DIR-DB-001` (Bloco 1)

### [DIR-DOM-002] Espaços financeiros isolados

- **Conceitos:** espaço financeiro, conta
- **Invariante:** Toda conta pertence a exatamente um espaço financeiro, que é a fronteira do seu livro. Valores de espaços diferentes nunca se misturam nem se somam implicitamente.
- **Gatilho (WHEN):** Ao criar contas, exibir saldos ou agregar valores.
- **Ação obrigatória (THEN):** Associar toda conta a um espaço e restringir saldos e agregações ao espaço corrente.
- **Antipadrão (NEVER):** Conta sem espaço, ou total que some contas de espaços diferentes sem que isso seja uma funcionalidade explícita.
- **Implementada por:** `DIR-DB-003`, `DIR-ARQ-011`
- **Status:** confirmada
- **Origem:** `DIR-DB-003` (Bloco 1)

### [DIR-DOM-003] Papéis no espaço financeiro

- **Conceitos:** membro, papel, dependente
- **Invariante:** Papéis: **dono** (espaço principal da pessoa), **administrador** (gerencia um grupo ou dependente), **membro** (participa de um grupo) e **dependente** (pessoa gerida, sem login ou com acesso restrito). Gestão de dependente é só um papel no espaço, sem vínculo de parentesco ou tutela; uma pessoa com login também pode ser gerida.
- **Gatilho (WHEN):** Ao atribuir ou alterar o papel de alguém em um espaço.
- **Ação obrigatória (THEN):** Atribuir o papel pela natureza do vínculo com o espaço.
- **Antipadrão (NEVER):** Usar "dono" para administrador de grupo; confundir membro com dependente; exigir parentesco/tutela para gerir dependente.
- **Implementada por:** `DIR-DB-002`, `DIR-DB-004`
- **Status:** confirmada
- **Origem:** `DIR-DB-002`, `DIR-DB-004` (Perguntas 17 e 20)

### [DIR-DOM-004] Todo espaço tem um gestor ativo

- **Conceitos:** espaço financeiro, membro, papel
- **Invariante:** Todo espaço tem sempre pelo menos um membro ativo com papel de dono ou administrador.
- **Gatilho (WHEN):** Ao remover, inativar ou rebaixar um membro.
- **Ação obrigatória (THEN):** Recusar a operação que deixaria o espaço sem gestor ativo.
- **Antipadrão (NEVER):** Remover, inativar ou rebaixar o último gestor ativo.
- **Implementada por:** `DIR-DB-005`
- **Status:** confirmada
- **Origem:** `DIR-DB-005` (Pergunta 21)

### [DIR-DOM-005] Ciclo de vida do membro

- **Conceitos:** membro, convite
- **Invariante:** Um membro passa por **convidado → ativo → removido**. A data de entrada existe só a partir de ativo; a remoção registra a data de saída e preserva o histórico.
- **Gatilho (WHEN):** Ao convidar, aceitar ou remover um membro.
- **Ação obrigatória (THEN):** Registrar cada transição com sua data e manter o membro removido no histórico.
- **Antipadrão (NEVER):** Apagar o membro removido ou marcar ativo/removido sem a data correspondente.
- **Implementada por:** `DIR-DB-006`
- **Status:** confirmada
- **Origem:** `DIR-DB-006` (Pergunta 22)

### [DIR-DOM-006] Acesso ao espaço por situação e papel

- **Conceitos:** membro, papel, espaço financeiro
- **Invariante:** Só membros ativos leem ou escrevem em um espaço; as permissões operacionais variam por papel (dono, administrador, membro, dependente).
- **Gatilho (WHEN):** Ao exibir ou executar qualquer operação em um espaço.
- **Ação obrigatória (THEN):** Negar acesso a quem não é membro ativo do espaço.
- **Antipadrão (NEVER):** Permitir leitura ou escrita por convidado pendente, membro removido ou pessoa de fora.
- **Implementada por:** `DIR-APP-003` (checagem e registro da negação); permissões por papel ainda sem regra de implementação.
- **Status:** `?` permissões por papel não detalhadas
- **Origem:** `db.md` — "Fora do escopo do banco" (Bloco 1, Perguntas 20 e 22)

## Contas e categorias

### [DIR-DOM-007] Categorias hierárquicas; só subcategorias recebem lançamentos

- **Conceitos:** categoria, subcategoria, lançamento
- **Invariante:** Categorias formam o plano orçamentário: categorias raiz agrupam, subcategorias recebem lançamentos.
- **Gatilho (WHEN):** Ao escolher a categoria de um lançamento ou compromisso.
- **Ação obrigatória (THEN):** Oferecer e aceitar apenas subcategorias como destino.
- **Antipadrão (NEVER):** Lançar diretamente em categoria raiz.
- **Implementada por:** `DIR-DB-007`, `DIR-DB-008`
- **Status:** confirmada
- **Origem:** `DIR-DB-007`, `DIR-DB-008` (Bloco 2)

### [DIR-DOM-008] Carteiras, cartões e reservas não têm hierarquia

- **Conceitos:** carteira, cartão, reserva
- **Invariante:** Carteiras, cartões e reservas são sempre contas de primeiro nível; nenhuma é filha de outra conta.
- **Gatilho (WHEN):** Ao criar ou mover essas contas.
- **Ação obrigatória (THEN):** Mantê-las sempre no topo.
- **Antipadrão (NEVER):** Aninhar carteira, cartão ou reserva sob outra conta.
- **Implementada por:** `DIR-DB-009`
- **Status:** confirmada
- **Origem:** `DIR-DB-009` (Pergunta 3)

### [DIR-DOM-009] Compromissos são classificados pela categoria acima deles; repasses, pela contraparte

- **Conceitos:** compromisso, categoria, repasse, cobrança
- **Invariante:** Conta a pagar, conta a receber e parcelamento herdam sua classificação orçamentária da primeira categoria acima deles. Um **repasse** é uma conta a pagar ou a receber cuja única função é repassar seus valores para uma contraparte de sentido oposto (a receber ↔ a pagar): ele fica ligado à contraparte, não a uma categoria — da dupla, um tem a categoria e o outro tem a contraparte. O repasse alcança a categoria pela contraparte, e repasses podem se encadear. **Exceção:** um compromisso aguardando aceite (conta a pagar de cobrança ainda não aceita pelo devedor) fica sem categoria até o aceite — e, por consequência, o repasse ligado a ele também. **Categoria opcional (`DEC-039`):** a recorrência e o acordo pontual podem não ter categoria enquanto nada foi lançado neles; o lançamento sempre tem. A categoria que faltar é pedida ao registrar o primeiro pagamento, e daí em diante pode ser trocada, mas não tirada. O parcelamento mês a mês segue o mesmo (`DEC-045`): a categoria escolhida na primeira parcela paga vale para as outras. O parcelamento no cartão continua exigindo ao criar, porque nasce lançado.
- **Gatilho (WHEN):** Ao criar um compromisso ou repasse, aceitar uma cobrança ou exibir a categoria de um compromisso.
- **Ação obrigatória (THEN):** Ligar o compromisso a uma subcategoria, ou, se for repasse, à sua contraparte; garantir que todo compromisso com lançamento alcance uma categoria, salvo na exceção do aceite pendente.
- **Antipadrão (NEVER):** Ligar um repasse diretamente a uma categoria; lançar em um compromisso sem categoria que não é repasse nem aguarda aceite; criar uma categoria "Sem categoria" para preencher a falta; manter cobrança aceita sem categoria.
- **Implementada por:** `DIR-DB-010`
- **Status:** confirmada
- **Origem:** `DIR-DB-010`, Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`); definição de repasse pelo usuário (2026-12-02); categoria opcional decidida em 01/01/2027 (`DEC-039`)

### [DIR-DOM-010] Arquivar preserva o histórico e congela a conta

- **Conceitos:** conta, arquivamento
- **Invariante:** Arquivar uma conta preserva todo o seu histórico; uma conta arquivada continua consultável, mas não recebe lançamentos novos. Arquivar é reversível (restaurar), exceto o parcelamento encerrado sem nenhuma parcela (`DIR-DOM-041`) e o acordo pontual, em que arquivar é cancelar: estorna o que ele tiver lançado e não se restaura (`DEC-036`). Arquivar também não muda o passado: no planner, o ciclo já pago de um acordo arquivado continua à vista e nos totais, sem ações, e os outros ciclos dele saem.
- **Gatilho (WHEN):** Ao arquivar, consultar ou lançar em uma conta.
- **Ação obrigatória (THEN):** Recusar lançamentos novos em conta arquivada e mantê-la acessível para consulta e restauração.
- **Antipadrão (NEVER):** Excluir definitivamente conta com histórico; tratar conta arquivada como inexistente.
- **Implementada por:** `DIR-DB-011`, `DIR-ARQ-010`
- **Status:** confirmada
- **Origem:** `DIR-DB-011` (Pergunta 2)

### [DIR-DOM-011] Carteira pode ficar com saldo negativo

- **Conceitos:** carteira, saldo
- **Invariante:** O sistema controla finanças, não é um banco: uma carteira pode ficar negativa.
- **Gatilho (WHEN):** Ao registrar saída de uma carteira.
- **Ação obrigatória (THEN):** Aceitar o lançamento independentemente do saldo disponível.
- **Antipadrão (NEVER):** Bloquear lançamento por saldo insuficiente ou tratar saldo negativo como erro.
- **Implementada por:** —
- **Status:** confirmada
- **Origem:** Decisão de produto (11/2026)

### [DIR-DOM-012] Reserva sem regra definida

- **Conceitos:** reserva
- **Invariante:** Reserva existe para uma funcionalidade futura de separar dinheiro real da carteira principal; ainda não há regra de negócio para ela.
- **Gatilho (WHEN):** Ao projetar telas ou fluxos que envolvam reservas.
- **Ação obrigatória (THEN):** Tratar reserva como fora de escopo até especificação.
- **Antipadrão (NEVER):** Inventar comportamento para reserva.
- **Implementada por:** `DIR-DB-012`
- **Status:** `?` feature futura
- **Origem:** `DIR-DB-012` (Pergunta 1)

## Contratos e ciclos

### [DIR-DOM-013] Término planejado × interrupção

- **Conceitos:** contrato, ciclo
- **Invariante:** O término planejado é a data em que o contrato acaba; interromper (pausar ou encerrar antes) só impede ciclos novos e não altera o histórico. Um contrato está ativado ou desativado, sem data nem período: enquanto está desativado, ciclo sem nada registrado não é esperado, e ciclo com registro continua valendo. Ao reativar, volta a valer a projeção normal, inclusive para os vencimentos do tempo em que ficou desativado.
- **Gatilho (WHEN):** Ao definir prazo, pausar ou encerrar antecipadamente um contrato.
- **Ação obrigatória (THEN):** Usar término planejado para o fim previsto e interrupção para parada antecipada.
- **Antipadrão (NEVER):** Apagar ou reescrever ciclos passados ao interromper; confundir pausa com término; esconder ou alterar um ciclo com lançamentos porque o contrato foi desativado; pedir ou guardar período de desativação.
- **Implementada por:** `DIR-DB-013`
- **Status:** confirmada
- **Origem:** `DIR-DB-013` (Pergunta 4); ativar e desativar sem período reafirmado em 28/12/2026 (`DEC-033`)

### [DIR-DOM-014] Frequência, intervalo e compromisso pontual

- **Conceitos:** contrato, frequência, ciclo
- **Invariante:** Um contrato recorrente se repete a cada _intervalo_ × _frequência_ (semanal, mensal, anual; ex.: a cada 2 meses). Um compromisso pontual não se repete e tem exatamente um ciclo.
- **Gatilho (WHEN):** Ao criar um contrato ou projetar seus ciclos.
- **Ação obrigatória (THEN):** Aplicar o intervalo como multiplicador e gerar um único ciclo para o pontual.
- **Antipadrão (NEVER):** Projetar mais de um ciclo para compromisso pontual.
- **Implementada por:** `DIR-DB-014`, `DIR-DB-042`
- **Status:** confirmada
- **Origem:** `DIR-DB-014`, `DIR-DB-042`

### [DIR-DOM-015] Ciclos começam na data de início e não têm lacunas

- **Conceitos:** contrato, ciclo, fechamento, vencimento
- **Invariante:** O 1º ciclo começa exatamente na data de início do contrato (nunca antes), fecha no primeiro dia de fechamento igual ou posterior ao início e vence no vencimento ligado a esse fechamento. Cada ciclo seguinte começa no dia seguinte ao fechamento anterior: sem lacunas nem sobreposições.
- **Gatilho (WHEN):** Ao calcular ou exibir os ciclos de um contrato.
- **Ação obrigatória (THEN):** Projetar ciclos contíguos a partir da data de início.
- **Antipadrão (NEVER):** Retroagir o 1º ciclo para antes do início; deixar buraco ou sobreposição entre ciclos.
- **Implementada por:** `DIR-DB-015`
- **Status:** confirmada
- **Origem:** `DIR-DB-015` (Pergunta 6)

### [DIR-DOM-016] Datas de fechamento e vencimento

- **Conceitos:** contrato, fechamento, vencimento
- **Invariante:** Um contrato define dia de fechamento e dia de vencimento; o mês de fechamento/vencimento só existe em contratos anuais. O fechamento não é exclusivo de cartão: contas a pagar e a receber também podem ter janela de fechamento.
- **Gatilho (WHEN):** Ao configurar datas de um contrato.
- **Ação obrigatória (THEN):** Pedir mês apenas em contratos anuais e permitir fechamento em cartões e compromissos.
- **Antipadrão (NEVER):** Pedir mês em contrato não anual; restringir fechamento a cartões.
- **Implementada por:** `DIR-DB-016`, `DIR-DB-017`
- **Status:** confirmada
- **Origem:** `DIR-DB-016`, `DIR-DB-017` (Perguntas 7 e 8)

### [DIR-DOM-017] Mudar datas não reescreve o passado

- **Conceitos:** contrato, ciclo, fatura
- **Invariante:** Mudar o dia de fechamento ou vencimento vale a partir de uma data; ciclos e faturas anteriores mantêm as datas que tinham.
- **Gatilho (WHEN):** Ao alterar fechamento ou vencimento de um contrato.
- **Ação obrigatória (THEN):** Registrar a nova regra com a data em que passa a valer.
- **Antipadrão (NEVER):** Alterar datas de ciclos ou faturas passados.
- **Implementada por:** `DIR-DB-018`
- **Status:** confirmada
- **Origem:** `DIR-DB-018` (Pergunta 9)

### [DIR-DOM-018] Valor esperado do ciclo e reajustes

- **Conceitos:** contrato, ciclo, reajuste
- **Invariante:** O valor esperado de um ciclo é a soma dos valores e reajustes do contrato que já vigoravam na data do ciclo. Um reajuste vale a partir da sua data; ciclos anteriores mantêm o valor antigo. O esperado é **projeção**: só ocupa o lugar dos valores de um ciclo sem lançamentos enquanto o vencimento dele não passou (ciclo futuro, em curso ou fechado aguardando pagamento). Não existe projeção no passado: ciclo vencido mostra só o que foi registrado (`DIR-DOM-036`), e a lista de ciclos no perfil de um compromisso não mostra ciclo vencido em que nada foi registrado. **Exceção:** no planner, esse ciclo pode ser um esquecimento e aparece como pendência a confirmar, com o valor esperado apenas como referência (`DIR-DOM-042`). **Pontual (`DEC-039`):** o contrato de vencimento único é dívida ou direito certo, e não projeção: sem lançamento, o valor dele continua valendo depois do vencimento. **Parcela mês a mês (`DEC-045`):** também é dívida certa, com o valor que o contrato dá na data original dela, mesmo que o dia do vencimento mude; é esse valor que é lançado ao pagar. **Sem valor definido (`DEC-042`, `DEC-043`):** uma recorrência ou um pontual pode não ter valor; sem lançamento, o ciclo dela não tem esperado, aparece sem número e fica fora dos totais, e o valor é informado ao pagar e vale só naquele ciclo.
- **Gatilho (WHEN):** Ao reajustar um contrato ou exibir o valor esperado de um ciclo.
- **Ação obrigatória (THEN):** Calcular o esperado acumulando os reajustes vigentes até a data do ciclo.
- **Antipadrão (NEVER):** Mostrar ou somar como zero o ciclo sem valor definido, ou estimar um valor para ele; usar só o último valor, ou aplicar reajuste retroativamente; somar a dívidas ou totais o esperado de um ciclo vencido (o que transformaria em dívida atrasada um mês em que nada foi registrado, ex.: contrato cadastrado com início retroativo), salvo no pontual e na parcela.
- **Implementada por:** `DIR-DB-019`
- **Status:** confirmada
- **Origem:** `DIR-DB-019` (Bloco 4, Pergunta 10); exceção do planner decidida em 27/12/2026 (`DEC-033`)

### [DIR-DOM-019] Fatura é calculada, não é um registro

- **Conceitos:** fatura, cartão, ciclo, lançamento
- **Invariante:** A fatura de um cartão é o conjunto dos lançamentos do cartão cuja competência cai na janela do ciclo. Não existe "editar fatura": muda-se a fatura mudando lançamentos.
- **Gatilho (WHEN):** Ao exibir ou alterar faturas.
- **Ação obrigatória (THEN):** Derivar a fatura dos lançamentos e da janela do ciclo.
- **Antipadrão (NEVER):** Tratar fatura como registro editável próprio.
- **Implementada por:** `DIR-DB-020`
- **Status:** confirmada
- **Origem:** `DIR-DB-020` (Bloco 4)

### [DIR-DOM-020] Situação de um compromisso é calculada

- **Conceitos:** compromisso, contrato, ciclo
- **Invariante:** Parcelas e ocorrências não são registros próprios: a situação de cada ciclo de um compromisso é calculada pelos lançamentos cuja competência cai na janela do ciclo. Todo compromisso tem um contrato. O contrato define *quando* (vigência, fechamento, vencimento); o valor realizado vem dos lançamentos e o valor esperado vem dos reajustes (`DIR-DOM-018`).
- **Gatilho (WHEN):** Ao exibir parcelas, ocorrências ou o estado de um compromisso.
- **Ação obrigatória (THEN):** Derivar a situação dos lançamentos e do contrato (`DIR-DOM-036`, `DIR-DOM-037`).
- **Antipadrão (NEVER):** Tratar parcela/ocorrência como algo que se marca manualmente (dispensar um ciclo também é um lançamento, `DIR-DOM-042`); compromisso sem contrato.
- **Implementada por:** `DIR-DB-040`
- **Status:** confirmada
- **Origem:** `DIR-DB-040`, Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)

### [DIR-DOM-021] Tipos de compromisso

- **Conceitos:** conta a pagar, conta a receber, parcelamento
- **Invariante:** Despesas/receitas recorrentes e obrigações pontuais são **contas a pagar ou a receber** com contrato (com término quando houver prazo). As a pagar podem ser pagas pela carteira ou no cartão, caso em que a dívida do ciclo vai para a fatura (`DIR-DOM-037`, Transferido); as a receber entram na carteira. **Parcelamentos** (no cartão ou mês a mês) são um tipo próprio (`DIR-DOM-022`).
- **Gatilho (WHEN):** Ao registrar um compromisso futuro.
- **Ação obrigatória (THEN):** Escolher o tipo pela natureza: recorrência/pontual × parcelamento.
- **Antipadrão (NEVER):** Tratar parcelamento como conta a pagar, ou recorrência como parcelamento.
- **Implementada por:** `DIR-DB-021`
- **Status:** confirmada
- **Origem:** `DIR-DB-021` (Bloco 4)

### [DIR-DOM-022] Parcelamento: no cartão a parcela é transferida, mês a mês é paga

- **Conceitos:** parcelamento, parcela, cartão, fatura, carteira, categoria
- **Invariante:** Um parcelamento divide uma compra em N parcelas mensais, termina na última parcela e é classificado em uma subcategoria; cada parcela é despesa da categoria, com a data dela. Mês a mês, a despesa só conta na categoria depois de paga.
  - **No cartão:** cada parcela é **transferida** para a fatura do cartão na sua data. Para o usuário, a parcela aparece como "Transferida" enquanto a fatura em que ela caiu está em aberto, e como "Paga" quando essa fatura é quitada (saldo zero). Pagamento parcial da fatura não marca nenhuma parcela como paga, porque o pagamento da fatura não é alocado por item.
  - **A modalidade é inferida (`DEC-038`):** o usuário escolhe o meio de pagamento; cartão é no cartão, carteira ou nenhum é mês a mês.
  - **Mês a mês (boleto/carnê, `DEC-045`):** as parcelas nascem em aberto, pelo contrato, e cada uma é **paga** pela carteira; criar o parcelamento não lança nem paga nenhuma. A parcela é lançada inteira no primeiro pagamento dela, mesmo em parte, e desfazer o pagamento tira também o lançamento. O valor dela só muda em "Ajustar valores".
- **Gatilho (WHEN):** Ao criar, exibir ou quitar parcelas de um parcelamento.
- **Ação obrigatória (THEN):** Distinguir as duas modalidades na exibição e nas ações disponíveis.
- **Antipadrão (NEVER):** Mostrar parcela de cartão como paga enquanto a fatura dela não está quitada, ou com a fatura quitada só em parte; oferecer "pagar parcela" pela carteira em parcelamento no cartão; nascer com parcelas mês a mês já pagas.
- **Implementada por:** `DIR-DB-022`
- **Status:** confirmada
- **Origem:** `DIR-DB-022` (Bloco 4)

## Lançamentos e datas

### [DIR-DOM-023] Dois relógios: data de caixa × competência

- **Conceitos:** lançamento, data de caixa, competência
- **Invariante:** Todo lançamento tem a data de caixa (quando o dinheiro move) e, quando tem relevância orçamentária ou de ciclo, a competência (a qual ciclo/orçamento pertence). Em transação à vista simples as duas coincidem; transferência entre carteiras não tem competência.
- **Gatilho (WHEN):** Ao registrar lançamentos ou agrupar por fatura, ciclo, orçamento ou fluxo de caixa.
- **Ação obrigatória (THEN):** Usar data de caixa para fluxo de caixa e competência para faturas, ciclos e orçamento.
- **Antipadrão (NEVER):** Enquadrar lançamento em fatura/ciclo pela data de caixa.
- **Implementada por:** `DIR-DB-030`, `DIR-DB-031`
- **Status:** confirmada
- **Origem:** `DIR-DB-030`, `DIR-DB-031` (Bloco 4, Pergunta 15)

### [DIR-DOM-024] Pagar atrasado ou adiantado quita o ciclo devido

- **Conceitos:** pagamento, ciclo, data de caixa, competência
- **Invariante:** Um pagamento registra a data real em que o dinheiro saiu, mas quita o ciclo a que se refere, mesmo se feito fora da janela desse ciclo.
- **Gatilho (WHEN):** Ao pagar ou receber um ciclo.
- **Ação obrigatória (THEN):** Associar o pagamento ao ciclo escolhido, mantendo a data real no caixa.
- **Antipadrão (NEVER):** Deixar um pagamento atrasado ou adiantado cair no ciclo do dia do pagamento.
- **Implementada por:** `DIR-DB-041`
- **Status:** confirmada
- **Origem:** `DIR-DB-041`, Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)

### [DIR-DOM-025] Lançamento à vista × transferência

- **Conceitos:** lançamento, categoria, transferência
- **Invariante:** Lançamento à vista envolve uma categoria (afeta o orçamento). Transferência move valor entre contas sem tocar categoria: entre carteiras/reservas, ou entre compromissos e cartões (ex.: parcela para a fatura).
- **Gatilho (WHEN):** Ao classificar um movimento de dinheiro.
- **Ação obrigatória (THEN):** Afetar orçamento só quando houver categoria.
- **Antipadrão (NEVER):** Transferência que altera categoria; lançamento à vista sem categoria.
- **Implementada por:** `DIR-DB-026`
- **Status:** confirmada
- **Origem:** `DIR-DB-026` (Pergunta 11)

### [DIR-DOM-026] Liquidação local × cobrança entre espaços

- **Conceitos:** pagamento, cobrança
- **Invariante:** Pagar um compromisso ou fatura do próprio espaço é liquidação local; pagar ou receber uma cobrança aberta entre espaços segue as etapas da cobrança (`DIR-DOM-030`).
- **Gatilho (WHEN):** Ao registrar uma quitação.
- **Ação obrigatória (THEN):** Usar o fluxo de cobrança apenas para cobranças entre espaços.
- **Antipadrão (NEVER):** Quitar cobrança entre espaços como pagamento local, ou o inverso.
- **Implementada por:** `DIR-DB-027`
- **Status:** confirmada
- **Origem:** `DIR-DB-027` (Pergunta 12)

### [DIR-DOM-027] Corrigir é estornar e relançar

- **Conceitos:** lançamento, estorno
- **Invariante:** Lançamentos não se editam nem se apagam: corrigir é estornar (lançamento inverso, uma única vez por lançamento) e, se for o caso, lançar de novo. Lançamentos estornados e seus estornos não contam em saldos, ciclos e faturas. **Exceção:** troca de categoria (`DIR-DOM-039`).
- **Gatilho (WHEN):** Ao corrigir valor, data ou conta de um lançamento.
- **Ação obrigatória (THEN):** Estornar e relançar, preservando o original no histórico.
- **Antipadrão (NEVER):** Editar ou apagar o lançamento original; estornar duas vezes o mesmo lançamento.
- **Implementada por:** `DIR-DB-029`, `DIR-DB-049`
- **Status:** confirmada
- **Origem:** `DIR-DB-029` (Pergunta 14)

### [DIR-DOM-028] Ajuste de saldo

- **Conceitos:** ajuste de saldo, conta
- **Invariante:** Ajustar o saldo é acertar uma conta ao valor real conferido: registra só a diferença, na própria conta, sem contrapartida em categoria ou outra conta. O ajuste de **valor zero** tem um único significado: dispensar um ciclo de uma conta a pagar ou a receber (`DIR-DOM-042`). Conferir um saldo que já está certo não registra nada.
- **Gatilho (WHEN):** Ao conciliar o saldo de uma conta com o real.
- **Ação obrigatória (THEN):** Registrar apenas a diferença na conta ajustada.
- **Antipadrão (NEVER):** Criar categoria ou conta fictícia para "fechar" o ajuste; registrar ajuste de valor zero com outro significado.
- **Implementada por:** `DIR-DB-028`
- **Status:** confirmada
- **Origem:** `DIR-DB-028` (Pergunta 13); valor zero decidido em 27/12/2026 (`DEC-033`)

## Cobranças e rateios

### [DIR-DOM-029] Rateio não altera a compra original

- **Conceitos:** rateio, cobrança, compra
- **Invariante:** Dividir uma compra com outro espaço cria uma cobrança nova; a compra original de quem pagou fica intacta e não sabe da cobrança. A cobrança pode ser editada, redividida ou estornada sem tocar a compra original.
- **Gatilho (WHEN):** Ao ratear uma compra já registrada.
- **Ação obrigatória (THEN):** Registrar o rateio como cobrança separada.
- **Antipadrão (NEVER):** Alterar valor ou contas da compra original para refletir a divisão.
- **Implementada por:** `DIR-DB-032`
- **Status:** confirmada
- **Origem:** `DIR-DB-032` (Bloco 5)

### [DIR-DOM-030] Etapas de uma cobrança

- **Conceitos:** cobrança, credor, devedor, repasse
- **Invariante:** Uma cobrança entre espaços tem 4 etapas:
  1. **Abrir:** o credor passa a ter a receber e o devedor a pagar.
  2. **Aceitar:** o devedor escolhe a categoria; nenhum dinheiro se move.
  3. **Pagar:** o devedor paga da carteira; a dívida dele zera, mas o credor ainda não recebeu.
  4. **Confirmar recebimento:** o credor confirma; o valor entra na carteira dele.
  Um devedor pode repassar a cobrança para um terceiro (cascata).
- **Gatilho (WHEN):** Ao exibir ou executar qualquer etapa de cobrança.
- **Ação obrigatória (THEN):** Respeitar a ordem e o efeito de cada etapa.
- **Antipadrão (NEVER):** Mover dinheiro no aceite; dar o credor por recebido quando o devedor apenas pagou.
- **Implementada por:** `DIR-DB-043`, `DIR-DB-044`
- **Status:** pendente de confirmação
- **Origem:** `DIR-DB-043`, `DIR-DB-044`, Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)

### [DIR-DOM-031] Efeito orçamentário da cobrança recebida

- **Conceitos:** cobrança, categoria, repasse
- **Invariante:** Ao confirmar o recebimento, a despesa sai da categoria de origem do credor e passa para a categoria do devedor; em repasses, os intermediários ficam equalizados automaticamente.
- **Gatilho (WHEN):** Ao confirmar recebimento ou exibir o impacto orçamentário de uma cobrança.
- **Ação obrigatória (THEN):** Aliviar a categoria de origem e onerar a do devedor.
- **Antipadrão (NEVER):** Exigir lançamentos artificiais para equalizar intermediários.
- **Implementada por:** `DIR-DB-047`
- **Status:** pendente de confirmação
- **Origem:** `DIR-DB-047`, Spec 2 (removida; ver git `769b4fd:specs/arvore_cobrancas.md`)

## Amizades

### [DIR-DOM-032] Amizade: um vínculo por par

- **Conceitos:** amizade, pessoa
- **Invariante:** Entre duas pessoas diferentes existe no máximo uma amizade; ninguém é amigo de si mesmo. Desfazer a amizade a apaga (não fica arquivada).
- **Gatilho (WHEN):** Ao solicitar ou desfazer amizade.
- **Ação obrigatória (THEN):** Recusar solicitação duplicada ou consigo mesmo.
- **Antipadrão (NEVER):** Duas amizades para o mesmo par; manter amizade desfeita como arquivada.
- **Implementada por:** `DIR-DB-033`, `DIR-DB-036`
- **Status:** confirmada
- **Origem:** `DIR-DB-033`, `DIR-DB-036`

### [DIR-DOM-033] Amizade com pessoa sem login exige aceite do gestor

- **Conceitos:** amizade, pessoa, dependente, gestor
- **Invariante:** Pode-se pedir amizade a uma pessoa sem login; o pedido fica pendente até um gestor dela aceitar.
- **Gatilho (WHEN):** Ao pedir amizade a pessoa sem login.
- **Ação obrigatória (THEN):** Criar como pendente aguardando o gestor.
- **Antipadrão (NEVER):** Proibir esse pedido ou aceitá-lo automaticamente.
- **Implementada por:** `DIR-DB-037`
- **Status:** confirmada
- **Origem:** `DIR-DB-037`

### [DIR-DOM-034] Bloqueio é unilateral e invisível

- **Conceitos:** amizade, bloqueio
- **Invariante:** Cada pessoa pode bloquear a outra independentemente; quem foi bloqueado nunca fica sabendo. Recusas causadas por bloqueio aparecem como erro genérico.
- **Gatilho (WHEN):** Ao bloquear, desbloquear ou recusar uma ação por bloqueio.
- **Ação obrigatória (THEN):** Manter o bloqueio visível só para quem bloqueou.
- **Antipadrão (NEVER):** Mostrar à outra pessoa que ela foi bloqueada, inclusive pela mensagem de erro.
- **Implementada por:** `DIR-DB-038`
- **Status:** confirmada
- **Origem:** `DIR-DB-038`; `db.md` — "Fora do escopo do banco" (privacidade do bloqueio)

### [DIR-DOM-035] Convites e cobranças exigem amizade ativa

- **Conceitos:** amizade, convite, cobrança, bloqueio
- **Invariante:** Convidar alguém para um espaço ou abrir cobrança com alguém exige amizade aceita e sem bloqueio em nenhum dos lados.
- **Gatilho (WHEN):** Ao convidar para espaço ou abrir cobrança.
- **Ação obrigatória (THEN):** Recusar quando não houver amizade aceita ou houver bloqueio.
- **Antipadrão (NEVER):** Registrar só um dos lados fingindo sucesso.
- **Implementada por:** `DIR-DB-039`
- **Status:** confirmada
- **Origem:** `DIR-DB-039`

## Semântica de ciclos

### [DIR-DOM-036] Valores de um ciclo

- **Conceitos:** ciclo, compromisso
- **Invariante:** Todo ciclo tem quatro valores:
  - **Restante:** o que falta quitar; resultado de tudo o que aconteceu no ciclo.
  - **Reconhecido:** o que entrou como dívida ou direito (compras, parcelas, ajustes e o que chegou transferido de outra conta).
  - **Pago:** o que foi reduzido com dinheiro (pagamento ou recebimento).
  - **Transferido:** o que foi reduzido passando a dívida adiante (para a fatura do cartão ou para uma cobrança).
- **Gatilho (WHEN):** Ao exibir o resumo de um ciclo.
- **Ação obrigatória (THEN):** Distinguir pago de transferido.
- **Antipadrão (NEVER):** Somar transferido como pago.
- **Implementada por:** `DIR-DB-045`
- **Status:** confirmada
- **Origem:** `DIR-DB-045`, Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`)

### [DIR-DOM-037] Situação de um ciclo

- **Conceitos:** ciclo, vencimento
- **Invariante:** A situação é calculada e avaliada nesta ordem (a primeira que se aplica vence):
  1. **Projetado:** ciclo começa no futuro e nada foi registrado.
  2. **Não registrado:** o vencimento passou e nada foi registrado no ciclo. Não é dívida: o passado não é projetado (`DIR-DOM-018`). Por isso não aparece na lista de ciclos do perfil de um compromisso; existe ao abrir um ciclo específico (ex.: navegar até uma fatura passada sem compras), ao filtrar por ele ou como pendência a confirmar no planner (`DIR-DOM-042`).
  3. **Dispensado:** ciclo de conta a pagar ou a receber em que tudo o que está registrado são ajustes de valor zero: a pessoa confirmou que não houve cobrança (`DIR-DOM-042`). Não é dívida e aparece no perfil do compromisso.
  4. **Pago:** pago ≥ total (com total > 0), ou a dívida transferida foi toda quitada no destino.
  5. **Transferido:** algo foi transferido, restante zero, pago < total e a dívida segue em aberto no destino.
  6. **Atrasado:** há restante e o vencimento passou (só acontece com algo registrado no ciclo, na parcela mês a mês ou no pontual, que atrasa mesmo sem valor definido), ou a dívida transferida venceu em aberto no destino.
  7. **Parcial:** algo pago, menos que o total, vencimento ainda não passou.
  8. **Pendente:** nada pago, há restante (ou a recorrência ou o pontual não tem valor definido), vencimento não passou, e a janela já fechou ou já há valor reconhecido.
  9. **Aberto:** demais casos (janela em curso, vencimento futuro).
  Variação usada em filtros/assistentes: **Quitado** (= Pago).

  **Pontual sem lançamento (`DEC-039`):** nunca é Projetado nem Não registrado. É Pendente até o vencimento e Atrasado depois dele, pelo valor do contrato ou, se não há um definido, sem número (`DEC-043`).
  **Parcela mês a mês sem lançamento (`DEC-045`):** também não. Conta como as lançadas, e fica Atrasada depois do vencimento.

  **Transferir uma dívida não a paga.** A situação de um ciclo transferido acompanha o ciclo da conta de destino em que a dívida caiu: Pago quando esse ciclo é quitado por inteiro, Atrasado quando ele vence em aberto, Transferido nos demais casos. Com mais de um destino, um destino atrasado basta para Atrasado, e Pago exige todos quitados. Só a situação acompanha o destino: os valores do ciclo não mudam, e o transferido continua não contando como pago (`DIR-DOM-036`). A parcela no cartão é um caso desta regra (`DIR-DOM-022`).
- **Gatilho (WHEN):** Ao exibir ou filtrar ciclos por situação.
- **Ação obrigatória (THEN):** Usar exatamente essas situações e essa precedência.
- **Antipadrão (NEVER):** Mostrar como Pago um ciclo cuja dívida transferida ainda não foi quitada no destino; mostrar como Atrasado um ciclo vencido de recorrência em que nada foi registrado; mostrar como Dispensado um ciclo que só zerou porque uma despesa foi compensada por um ajuste; criar situação nova na tela sem regra aqui.
- **Implementada por:** `DIR-DB-046`
- **Status:** pendente de confirmação (extraída do código)
- **Origem:** `DIR-DB-046`; `domain/cycles/infra/repositories/cycle-status-sql.registry.ts`; "Não registrado" como situação de ciclo vencido sem lançamento decidido em 11/12/2026 (não há projeção no passado); situação do ciclo transferido acompanha o destino, decidido em 12/12/2026; "Dispensado" decidido em 27/12/2026 (`DEC-033`)

## Escopo e exceções

### [DIR-DOM-038] Sem comprovante em lançamento

- **Conceitos:** anexo, lançamento
- **Invariante:** Anexar comprovante a um lançamento está fora de escopo.
- **Gatilho (WHEN):** Ao projetar telas de lançamento.
- **Ação obrigatória (THEN):** Não oferecer anexo em lançamentos.
- **Antipadrão (NEVER):** Projetar upload de comprovante em lançamento.
- **Implementada por:** `DIR-DB-035`
- **Status:** confirmada
- **Origem:** `DIR-DB-035` (Pergunta 26)

### [DIR-DOM-039] Trocar a categoria reclassifica o histórico

- **Conceitos:** compromisso, categoria, lançamento
- **Invariante:** Trocar a categoria de um compromisso reclassifica também os lançamentos já feitos (todos ou os escolhidos) sem estorno, porque só muda a classificação orçamentária, não valores nem contas. Trocar cartão, conta ou valor segue `DIR-DOM-027` (estorno e relançamento).
- **Gatilho (WHEN):** Ao trocar a categoria de um compromisso.
- **Ação obrigatória (THEN):** Reclassificar os lançamentos selecionados que não foram estornados.
- **Antipadrão (NEVER):** Estender essa exceção a carteiras, cartões ou compromissos (qualquer coisa além da categoria).
- **Implementada por:** `DIR-DB-048`
- **Status:** pendente de confirmação (extraída do código e da armadilha do workflow)
- **Origem:** `modules/installments/infra/repositories/installment-prisma.repository.ts` (`changeCategory`); `.agents/workflows/connect-mock-to-backend.md`

### [DIR-DOM-040] Tipos de lançamento

- **Conceitos:** lançamento, compra, provisão, pagamento, transferência, cobrança, ajuste
- **Invariante:** Todo lançamento é de um destes tipos:
  - **Compra/lançamento direto:** gasto ou receita à vista em uma categoria.
  - **Provisão:** reconhece uma dívida ou direito futuro em um compromisso (ex.: cada parcela de um parcelamento) e a despesa ou receita na categoria, sem mover dinheiro.
  - **Pagamento:** dinheiro da carteira quita um compromisso ou fatura do próprio espaço. Quando a quitação faz o dinheiro entrar na carteira (conta a receber, cobrança recebida), ela é exibida como **Recebimento**.
  - **Transferência:** valor muda de conta sem tocar categoria (entre carteiras, ou dívida mudando de dono, como parcela indo para a fatura).
  - **Etapas da cobrança:** abrir, pagar e receber (`DIR-DOM-030`).
  - **Ajuste de saldo:** acerta uma conta ao valor real (`DIR-DOM-028`).
  - **Estorno:** anula um lançamento anterior (`DIR-DOM-027`).
- **Gatilho (WHEN):** Ao exibir, rotular ou criar lançamentos.
- **Ação obrigatória (THEN):** Classificar e rotular cada lançamento por um único tipo.
- **Antipadrão (NEVER):** Tratar provisão como pagamento (provisão não move dinheiro) ou transferência como despesa.
- **Implementada por:** `DIR-DB-022`, `DIR-DB-026`, `DIR-DB-027`, `DIR-DB-028`, `DIR-DB-029`, `DIR-DB-044`
- **Status:** confirmada
- **Origem:** Spec 1 (removida; ver git `769b4fd:specs/contrato_obrigacoes.md`) (§5, tabela de tipos)

### [DIR-DOM-041] Encerrar parcelamento cancela o que falta; arquivar só guarda o quitado

- **Conceitos:** parcelamento, parcela, arquivamento, encerramento
- **Invariante:** São duas ações. **Arquivar** só vale para o parcelamento quitado, não muda parcela, pagamento nem saldo, e pode ser desfeito. **Encerrar** é para a compra cancelada ou o cadastro errado, e não pode ser desfeito: as parcelas consolidadas (pagas, ou em fatura já fechada) ficam como estão; a paga em parte fica com o valor já pago; as outras são canceladas, inclusive as atrasadas, e o término passa a ser a última que fica. O encerrado continua na lista com o que sobrou; se não sobrou nenhuma parcela, sai da lista, fica arquivado e não volta. **Excluir o cadastro errado (`DEC-047`):** no parcelamento no cartão em que nada foi pago, mesmo já encerrado, todas as parcelas são estornadas, inclusive as de fatura fechada, e ele sai da lista sem volta; é recusado quando alguma das faturas dele tem pagamento, mesmo em parte. Nada é apagado: a parcela lançada é estornada, e a que só existe no contrato passa a valer zero (`DEC-045`).
- **Gatilho (WHEN):** Ao oferecer, confirmar ou gravar o arquivamento ou o encerramento de um parcelamento, e ao cancelar parcela em "Ajustar valores".
- **Ação obrigatória (THEN):** Oferecer arquivar só no quitado e encerrar só enquanto há parcela em aberto. Na confirmação de encerrar, dizer que não dá para desfazer, quantas parcelas ficam, quantas são canceladas e quantas delas estão atrasadas. Recusar o encerramento quando o cartão das parcelas a cancelar está arquivado.
- **Antipadrão (NEVER):** Cancelar parcela ao arquivar; arquivar com parcela em aberto; cancelar parcela com pagamento ou deixá-la valendo menos que o já pago, também em "Ajustar valores".
- **Implementada por:** —
- **Status:** confirmada
- **Origem:** `DEC-046`

### [DIR-DOM-042] Ciclo vencido sem registro: a confirmar, até a pessoa decidir

- **Conceitos:** ciclo, compromisso, planner, dispensa
- **Invariante:** Um ciclo vencido em que nada foi registrado (`DIR-DOM-037`, Não registrado) pode ser só um esquecimento. No planner, ele é uma **pendência a confirmar**: aparece com o valor esperado como referência, separado dos totais, até a pessoa escolher uma saída.
  - **É pendência** quando as três condições valem: o compromisso é conta a pagar ou a receber (fatura de cartão sem compras não é pendência); o vencimento é igual ou posterior ao dia em que o compromisso foi cadastrado; e o compromisso não está desativado (`DIR-DOM-013`). O acordo pontual e a parcela nunca são pendência: sem lançamento, já são dívida (`DIR-DOM-037`).
  - **Período:** o planner mostra só os ciclos que vencem no período escolhido (um mês, um trimestre ou outro intervalo). Pendências e atrasados de fora dele não aparecem nem entram nos totais.
  - **Saídas:** *ainda vou pagar* (ou receber) registra a despesa ou a receita naquele ciclo, que passa a Atrasado; *já paguei* (ou recebi) registra a despesa ou a receita e o pagamento juntos, com a data real (`DIR-DOM-024`); *não houve cobrança* dispensa o ciclo.
  - **Valor e categoria:** *ainda vou pagar* pede o valor, já preenchido com o esperado, que vale só naquele ciclo; e pede a categoria quando o compromisso não tem uma, que fica gravada nele (`DEC-039`).
  - **Dispensar** é registrar um ajuste de valor zero na competência do ciclo (`DIR-DOM-028`). Vale só para aquele ciclo. A dispensa não pede categoria, porque não há valor a classificar. Lançar depois uma despesa ou um pagamento no ciclo faz a situação voltar a ser calculada por eles; estornar a dispensa devolve o ciclo a Não registrado.
- **Gatilho (WHEN):** Ao listar ciclos no planner ou ao resolver um ciclo vencido sem registro.
- **Ação obrigatória (THEN):** Mostrar a pendência fora dos totais e oferecer as três saídas.
- **Antipadrão (NEVER):** Registrar a despesa automaticamente no vencimento (o valor pode ter mudado ou a cobrança não ter existido); mostrar a pendência no perfil do compromisso; registrar só o pagamento em *já paguei*, o que faria um valor parcial aparecer como Pago; tratar "a confirmar" como uma situação nova, porque a situação continua sendo Não registrado.
- **Implementada por:** `DIR-DB-019`, `DIR-DB-028`, `DIR-DB-046`
- **Status:** confirmada
- **Origem:** decisão de 27/12/2026 na definição do planner, com o período escolhido como limite em 28/12/2026 (`DEC-033`)

### [DIR-DOM-043] Cartão não tem primeira fatura

- **Conceitos:** cartão, fatura, fechamento, vencimento
- **Invariante:** As faturas de um cartão não têm começo nem fim: o dia em que ele foi cadastrado não limita nada. Qualquer fatura, anterior ou futura, abre e recebe lançamento. Antes do primeiro prazo cadastrado valem os dias de fechamento e vencimento mais antigos do cartão. Fatura sem lançamento aparece vazia, nunca atrasada, e não entra em listas de pendência nem em totais. É a exceção da `DIR-DOM-015` para o cartão.
- **Gatilho (WHEN):** Ao navegar pelas faturas, escolher a fatura de um lançamento ou lançar no cartão com data passada.
- **Ação obrigatória (THEN):** Oferecer as mesmas faturas em toda tela, sem perguntar nem avisar sobre o começo do cartão.
- **Antipadrão (NEVER):** Desativar a navegação para trás no dia do cadastro; pedir a primeira fatura; lançar numa fatura que não abre.
- **Implementada por:** `DIR-DB-015`
- **Status:** confirmada
- **Origem:** `DEC-047`

### [DIR-DOM-044] Valor definido da fatura

- **Conceitos:** fatura, cartão, ajuste de saldo, lançamento
- **Invariante:** A pessoa pode informar o total que veio do banco sem lançar cada compra. Só a diferença para os lançamentos é registrada, como ajuste (`DIR-DOM-028`) dentro da fatura, que continua calculada (`DIR-DOM-019`). Essa parte aparece como **Não detalhado**, não tem categoria e conta no total, no limite do cartão e no que falta pagar. Há no máximo um ajuste válido por fatura: definir de novo estorna o anterior, e dá para removê-lo. Compra ou parcela lançada depois **soma** ao total, a menos que a pessoa diga que ela já estava nele: aí o valor dela sai do não detalhado, e o total não muda. Ela não pode ser maior que o não detalhado da fatura em que cai; no parcelamento, isso vale para cada parcela, e a que cai em fatura sem valor definido só soma. O total pode ser menor que o lançado, mas nunca menor que o já pago; na fatura paga, subir o total reabre o que falta. Vale na fatura atual e nas passadas.
- **Gatilho (WHEN):** Ao definir, trocar ou remover o valor de uma fatura, e ao mostrar o total dela.
- **Ação obrigatória (THEN):** Registrar só a diferença e mostrar quanto do total não está detalhado.
- **Antipadrão (NEVER):** Guardar o total como um dado próprio da fatura; criar compra ou categoria fictícia para fechar a diferença; definir o valor de fatura que ainda não começou; registrar num cartão ajuste com outro significado; decidir sozinho que uma compra já estava no total.
- **Implementada por:** `DIR-DB-028`
- **Status:** confirmada
- **Origem:** `DEC-049`
