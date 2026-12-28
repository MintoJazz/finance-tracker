# Planner de acordos (`agreements-planner`)

> **Situação:** rascunho de 28/12/2026, aguardando as respostas de "Em aberto". É a entrada da etapa de contrato (`.agents/workflows/define-screen-contract.md`).
> **Protótipo:** [Planner de acordos](https://claude.ai/artifact/MSBbsjwKVRxUPrU7xSWuG5), desktop e mobile. Onde o protótipo e este arquivo divergirem, vale este arquivo.
> **Regras:** `DEC-033`, `DIR-DOM-013`, `DIR-DOM-018`, `DIR-DOM-037` e `DIR-DOM-042`, corrigidas em 28/12/2026 e já presentes nesta branch.

Tela onde a pessoa resolve os ciclos de **todos** os acordos: recorrências, parcelamentos e pontuais (pagamentos planejados e recebimentos esperados). O perfil de cada acordo mostra o histórico; o planner mostra o que falta resolver.

Os itens marcados com **(A1)**, etc. dependem de uma resposta em "Em aberto". O texto já supõe a recomendação.

## Entrada

### Ciclos do período

- Mostra, por ciclo:
  - título: a descrição do acordo, no formato do tipo dele (ver "Título por tipo de acordo");
  - subtítulo: a categoria do acordo; na fatura, "Fatura de {mês de referência}";
  - vencimento e situação, juntos;
  - valor e, junto dele, quanto já foi pago ou recebido;
  - direção: a pagar ou a receber;
  - tipo do acordo, fora da linha do desktop;
  - no ciclo vencido sem registro, o valor esperado, só como referência.
- Organiza em três grupos, por vencimento:
  - **Precisa de atenção:** atrasados e vencidos sem registro;
  - **A vencer:** projetados, abertos, pendentes e parciais;
  - **Concluídos:** pagos, recebidos e dispensados.
- Fatura de cartão é um ciclo só. As parcelas que caem nela não aparecem no planner, nem na linha nem na gaveta do mobile: quem quiser vê-las usa "Abrir fatura" **(A3)**. Parcelas mês a mês, pagas pela carteira, são ciclos próprios.
- Permite, conforme o ciclo:
  - abrir a recorrência, o parcelamento ou a fatura; o pontual não tem essa ação, porque não tem página;
  - no vencido sem registro: "Ainda vou pagar" (ou receber) e "Não houve cobrança" (ou recebimento);
  - no dispensado: desfazer a dispensa;
  - na recorrência: desativar, com ação direta;
  - no pontual: editar e cancelar.
- Percorre: o período escolhido (mês ou trimestre), pelo vencimento, com busca por nome ou categoria e filtros por tipo de acordo, direção e grupo.
- Estados desta tela:
  - só entram ciclos que vencem no período escolhido; atrasados lançados de antes dele viram um aviso com atalho **(A8)**;
  - ficam de fora os sem registro que venceram antes do cadastro do acordo;
  - recorrência desativada só mostra ciclos com lançamento (`DIR-DOM-013`).

### Totais do período

- Mostra: falta pagar, falta receber, já pago e já recebido.
- Mostra à parte: a soma esperada dos sem registro, que fica **fora** dos quatro totais; e quantos ciclos do período ainda são projetados, que ficam **dentro** deles.
- Atrasados de antes do período não entram nos totais.
- Busca e filtros não mudam os totais.

### Recorrências desativadas

- Mostra: descrição, categoria e valor.
- Permite: ativar, com ação direta, e abrir a recorrência.
- Percorre: tudo de uma vez. Não depende do período nem entra nos totais.

### Novo acordo pontual

- Mostra: direção (pagamento planejado ou recebimento esperado), nome, valor, data prevista e **categoria**.
- Permite: criar e editar.

## Fora desta iteração

- Registrar pagamento ou recebimento e "Já paguei" / "Já recebi": vêm na etapa seguinte, com as ações do formulário de operações.
- Cobranças e rateios: núcleo social.
- Criar recorrência ou parcelamento a partir do planner.

## Decisões

### Ditas pelo dono

1. O planner é a tela operacional dos ciclos de todos os acordos. Pontuais são pagamentos planejados e recebimentos que a pessoa sabe que vai receber.
2. O ciclo projetado que venceu sem registro não aparece no perfil do acordo, mas aparece no planner, dentro do horizonte.
3. Dispensar um ciclo é um lançamento de ajuste (valor zero, na competência do ciclo), sem tabela própria.
4. Dá para ativar e desativar recorrências pelo planner, com ação direta, sobre o ativa/desativada que já existe. Não há período de pausa: o dono o rejeitou em 28/12/2026 ("isso nem existe em persistencia").
5. No desktop, a lista parte da tabela padrão de ciclos: títulos e subtítulos em colunas, sem badges, ações em um botão lateral que abre um menu.
6. Vencimento e situação ficam na mesma coluna.
7. Não há coluna de acordo: o título do ciclo traz a descrição do acordo, no formato de cada tipo (13), e o subtítulo é a categoria.
8. Título e subtítulo são definidos pelo backend. O frontend não recebe escopo nem parâmetro para isso.
9. O pagamento de ciclos vem depois do planner.
10. Nos perfis de recorrência e de parcelamento, a situação também perde a etiqueta e o valor ganha cor, como no planner (28/12/2026, antiga A5).
11. O pontual já nasce lançado, como dívida ou direito. Por isso o cadastro pede a categoria, e dá para cancelar um plano que não aconteceu (28/12/2026, antiga A2). O dono respondeu só "sim" a uma pergunta com duas opções; esta é a leitura da opção recomendada, salvo correção dele.
12. A fatura de cartão aparece como uma linha (28/12/2026: "acho que da de mostrar a fatura").
13. Cada tipo de acordo tem a sua formatação de título. No parcelamento, o número da parcela fica no título, junto com o nome e sem a palavra "Parcela": "Notebook · 3 de 10" (28/12/2026, antiga A6). Vale no desktop e no mobile, porque o título vem pronto do backend (8).
14. O planner mostra só os ciclos do período escolhido, que pode ser um trimestre, sem puxar pendências de fora dele (28/12/2026: "por que ele iria pegar coisas de fora do periodo planejado??").
15. Com a recorrência desativada, os ciclos sem lançamento somem do planner, e os que têm lançamento continuam (28/12/2026: "isso mesmo").
16. O pontual não tem "Abrir o acordo", porque não tem página (28/12/2026: "por enquanto vai ser isso").
17. Na fatura, o título é o nome do cartão e o subtítulo é "Fatura de {mês de referência}" (28/12/2026).
18. "Ainda vou pagar" pede o valor, já preenchido com o esperado (28/12/2026, antiga A7).

### No protótipo ou nas regras, sem confirmação expressa

Foram apresentadas ao dono, que seguiu adiante sem comentar. Valem até ele dizer o contrário.

19. "Não registrada" fica fora dos totais, com o valor esperado como referência.
20. As desativadas ficam em um grupo próprio, no fim da lista.
21. O desktop não tem janela de detalhe. No mobile, o toque abre a gaveta do ciclo.
22. O ícone da linha é o do acordo, e não o da situação.

## Em aberto

Cada item muda o contrato ou uma tela que já existe.

| # | Pergunta | Recomendação | O que muda |
| --- | --- | --- | --- |
| A1 | Onde mora o pontual? | **Em `agreements`, sem domínio próprio** (recomendação mudada em 28/12/2026). Ele é o acordo de um ciclo só, sem regra que os outros não tenham. O lançamento comum aos três mora em `movements`. Ver "Pontual e acordo". | Onde moram o cadastro, a edição e o cancelamento. |
| A3 | O planner precisa mostrar as parcelas que estão dentro da fatura? | Não. O que se paga é a fatura, e "Abrir fatura" leva ao perfil do cartão no período dela, que já existe e lista as parcelas entre os lançamentos (conferido no código em 28/12/2026). A linha única da fatura já está decidida (12). | Contrato da fatura e gaveta do mobile: sem lista de parcelas. O protótipo que as mostrar fica desatualizado. |
| A8 | Atrasados **já lançados** de antes do período ganham um aviso no topo ("1 conta atrasada antes deste período"), com atalho? | Sim. Sem ele, uma dívida de fevereiro não aparece para quem olha março. | Uma leitura nova, fora dos totais. A `DIR-DOM-042` diz hoje que atrasados de fora do período não aparecem; o aviso pediria uma exceção nela. |

### Título por tipo de acordo

O código já formata o título por tipo, mas só para o perfil, onde o nome do acordo está no topo da tela. No planner, o nome precisa entrar no título. A coluna "No planner" é proposta, exceto os formatos do parcelamento (13) e da fatura (17), que o dono definiu.

| Tipo | Hoje, no perfil | No planner |
| --- | --- | --- |
| Parcelamento | "Parcela 3 de 10" (`toInstallmentCycle`) | "Notebook · 3 de 10" |
| Recorrência | "Dezembro 2026" na mensal, "07/12 - 13/12/2026" na semanal, "2026" na anual (rótulo do motor de ciclos) | "Aluguel". O período não entra: o vencimento está na coluna ao lado. |
| Fatura | "Dezembro 2026" (`toCardInvoiceCycle`) | título "Nubank" e subtítulo "Fatura de dezembro" (17). O mês é o do vencimento, como já sai no perfil do cartão. |
| Pontual | não há perfil; o motor de ciclos usa a data de vencimento | "Conserto do carro" |

Os perfis não mudam. O planner monta o próprio título no backend, por tipo, no mesmo campo `title` do `CycleListItem` (`DIR-ARQ-013`). A busca por nome usa o nome do acordo, e não o título montado.

### Pontual e acordo

O dono perguntou (28/12/2026) o que o pontual precisa além de `agreements` e se a mecânica não é comum aos três tipos. É. Leitura do código na mesma data, sem alterá-lo:

| Mecânica | Parcelamento | Recorrência | Pontual | Onde fica |
| --- | --- | --- | --- | --- |
| Conta com contrato: nome, categoria, datas e valor | Grava conta e contrato juntos | Igual | Igual, com `frequency = ONCE` | `agreements`. Hoje cada um repete a gravação da conta. |
| Lançar a despesa ou a receita de um ciclo na categoria (`ACCRUAL`) | Existe (`buildSingleInstallmentEntries`), só para o sentido a pagar | Não existe; é o "Ainda vou pagar" | Não existe; é o cadastro | `movements`, dono do razão, ao lado de `buildDirectEntry`, nos dois sentidos. |
| Desfazer o lançamento (`REVERSAL`) | Existe, escrito duas vezes (`changeCard` e `adjustValues`) | Não existe | Não existe; é o cancelamento | `movements`. |
| Mudar o valor lançado (estorno e lançamento novo) | Existe (`adjustValues`) | Não existe | Não existe; é a edição | `movements`. |
| Resolver ou criar a categoria | Feature usa `categories` | Igual | Igual | `categories`, como hoje. |
| Repetição, próximo vencimento, ativar e desativar | não tem | `recurrences` | não tem | Fica. |
| Divisão, cartão, fatura e progresso | `installments` | não tem | não tem | Fica. |

**O que sobra só do pontual:** o formulário (direção, nome, valor, data e categoria), a condição de cancelar (por exemplo, recusar se já houve pagamento) e a mudança da data. Ele não tem página, listagem nem situação próprias. Isso cabe nas features de criar, editar e cancelar, e não justifica uma pasta em `domain/`.

**Por que a recomendação mudou:** a anterior dizia que `agreements` precisaria conhecer a categoria. Não precisa: a feature resolve a categoria em `categories`, e a conta guarda só a ligação. "Acordo de ciclo único" também é uma característica do contrato, e não de quem o usa (`DEC-025`, `DEC-026`).

**Quando rever:** se o pontual ganhar página, listagem ou regra própria.

**O que muda no código, na etapa do pontual:**

- `movements` ganha lançar, estornar e trocar o valor de um ciclo. O repositório dele hoje só grava lançamento direto. O parcelamento passa a usar o mesmo, depois que a branch de arquivamento dele (`claude/project-thread-59m9ms`) for juntada, porque ela também altera esse repositório.
- `agreements` ganha a gravação da conta com o contrato e a conversão de "a pagar / a receber" no tipo da conta (`toBalanceType`, hoje em `recurrences`). A recorrência passa a usar `buildNewAgreement`, que ela repete.
- O ciclo de conta a pagar ou a receber como linha da lista (`toRecurrenceCycleItem`) vai para `cycles`.
- O ajuste de prazos (`normalizeDeadlines`) recusa frequência única, então a mudança de data do pontual precisa ser tratada.
- O vínculo do extrato (`account-link.ts`) sempre abre a página da recorrência, que não encontra pontuais.

## O que o design supõe e o que existe hoje

Conferido no schema e no código em 28/12/2026. **Nada aqui exige campo, tabela ou migração:** a única parte que exigia era o período de pausa, retirado.

| O design supõe | Hoje | O que exige |
| --- | --- | --- |
| Ciclos de todos os acordos juntos | A agregação lê **uma conta por vez** (`CycleAggregationPrismaFetcher`), e o parcelamento tem consulta própria (`listParcelsStatus`), também um por vez | Leitura nova, para vários acordos |
| Situação Paga, Parcial e "já pago / já recebido" | A leitura calcula, mas **nenhuma tela grava pagamento** (`SETTLEMENT`); só o seed tem | Escrita, na etapa de pagamento. Até lá, com dados reais, esses totais ficam em zero e "Concluídos" só tem dispensados |
| Recorrência Atrasada ou Pendente | **Nenhuma tela lança a despesa da recorrência** (`ACCRUAL`); só o parcelamento lança | "Ainda vou pagar" será a primeira. Até ela existir, toda recorrência vencida aparece como "Não registrada" |
| Valor esperado no vencido sem registro | A consulta calcula, mas devolve zero | Mudança de leitura |
| "Não houve cobrança" e desfazer | O banco aceita ajuste de valor zero. Nenhuma tela grava ajuste, e a situação "Dispensada" não existe (hoje sairia como "Aberta") | Ação nova e situação nova no código |
| Criar, editar e cancelar pontual | O schema aceita (`frequency = ONCE`), e o motor gera o ciclo único. Não há tela nem ação. O estorno só existe dentro do parcelamento | Ações novas |
| "Abrir o acordo" no pontual | **Não existe página** de pontual | Nada: a ação fica de fora (16) |
| Subtítulo com a categoria | Existe em recorrência e parcelamento. **Fatura não tem categoria** | Nada além do contrato: a fatura usa "Fatura de {mês}" (17) |
| Título e subtítulo prontos, direção, tipo e ícone do acordo | O `CycleListItem` só tem título | Mudança de contrato |
| Período de um mês | O cálculo tem trimestre, ano e 12 meses corridos | Mudança de código |
| Aviso de atrasados de antes do período **(A8)** | Há consulta de atraso, sem fatura nem parcelamento e só pela data de hoje | Leitura nova |
| Fora os vencidos antes do cadastro | `Agreement.createdAt` existe | Filtro na leitura |
| Busca, filtros e totais do período | Não existem para vários acordos | Leitura nova |
| Ativar e desativar; lista das desativadas | Existem (`Agreement.isActive`, `set-recurrence-active`, filtro da listagem). Os ciclos do perfil não olham o `isActive` | Só o filtro na leitura do planner |
| Abrir recorrência, parcelamento e fatura | Existem | Nada |

## Para a etapa de contrato

### Pré-condições

| Pré-condição | Estado em 28/12/2026 |
| --- | --- |
| Regras do planner na branch de trabalho | **Falta juntar.** Corrigidas (sem período de pausa, só o período escolhido) e presentes na branch deste documento, mas não na `refat/backlog-base`. |
| `CycleListItem` com o que o planner mostra | **Falta.** Não tem subtítulo, acordo nem direção. É contrato comum: muda antes, em trabalho próprio, junto com os perfis e a escolha de fatura nas operações. A5 já respondida: vale para o planner e para os perfis. |
| Regra que permita o subtítulo pronto | **Falta ajustar.** O comentário do `CycleListItem` diz que ele não carrega subtítulo pronto. A decisão 8 prevalece, e o texto precisa acompanhar. A `DIR-ARQ-013` já manda o rótulo vir do contexto, no backend. |
| Situação "Dispensada" | **Falta no código.** Existe só na regra. |
| Cadastro do pontual | **Falta.** Depende da A1. Usa `agreements` e a mecânica de lançamento em `movements`. |
| Navegação por período | Existe (`MacroHorizonInfo`). O horizonte de um mês ainda não. |
| Tabela e lista de ciclos | Existem (`CycleTable`, `CycleList`). |

### Divisão em features

| Feature | O que cobre | Pode começar |
| --- | --- | --- |
| `agreements-planner` | ciclos do período, totais, desativadas e o ativar/desativar que já existe em `set-recurrence-active` | depois do ajuste do `CycleListItem`; o mock já pode trazer pontuais |
| ciclo sem registro | "Ainda vou pagar", dispensar e desfazer | logo depois da listagem do planner |
| acordo pontual | criar, editar e cancelar | depois da mecânica de lançamento em `movements`, que o ciclo sem registro também usa |

Os nomes das duas últimas ficam para a etapa de contrato (`DIR-ARQ-017`).

### Casos de borda a levar ao checkpoint

| Caso | Proposta |
| --- | --- |
| Ciclo pago em parte | "Falta pagar" soma o restante, e "já pago" soma o que foi pago. O protótipo não tem esse caso. |
| Fatura sem compras | Não aparece: não há o que pagar, e a `DIR-DOM-042` já a exclui das pendências. |
| Acordo arquivado com ciclo no período | Sai da lista (`DIR-UX-008`). Efeito a confirmar: o que foi pago nele também sai de "já pago". |
| Recorrência semanal | Várias linhas com o mesmo nome no período. O ciclo se identifica pelo acordo e pelo início, nunca pelo nome. |
| Recorrência reativada | Os vencimentos do intervalo parado aparecem como "Não registrada" se o período escolhido os incluir, porque o sistema não guarda quando ela ficou desativada. "Não houve cobrança" os resolve. |

### Limites dos dados

Nomes de até 100 caracteres (no parcelamento, o corte do título não pode esconder o número da parcela), valores de sete dígitos ou mais e vários acordos vencendo no mesmo dia.
