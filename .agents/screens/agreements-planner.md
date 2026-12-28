# Planner de acordos (`agreements-planner`)

> **Situação:** rascunho de 28/12/2026, aguardando as respostas de "Em revisão" e de "Em aberto". É a entrada da etapa de contrato (`.agents/workflows/define-screen-contract.md`).
> **Protótipo:** [Planner de acordos](https://claude.ai/artifact/MSBbsjwKVRxUPrU7xSWuG5), desktop e mobile. Onde o protótipo e este arquivo divergirem, vale este arquivo.
> **Regras:** `DEC-033`, `DIR-DOM-013`, `DIR-DOM-018`, `DIR-DOM-037` e `DIR-DOM-042`, na versão da branch local `claude/project-thread-3vdubo` (ainda sem merge).

Tela onde a pessoa resolve os ciclos de **todos** os acordos: recorrências, parcelamentos e pontuais (pagamentos planejados e recebimentos esperados). O perfil de cada acordo mostra o histórico; o planner mostra o que falta resolver.

Os itens marcados com **(A1)**, etc. dependem de uma resposta em "Em aberto". O texto já supõe a recomendação.

> **Em revisão desde 28/12/2026: período do planner (R1) e pausa (R2).** O dono questionou os dois. Os trechos marcados com **(R1)** e **(R2)** ainda descrevem a versão anterior e não valem como entrada do contrato até ele responder. Ver "Em revisão".

## Entrada

### Ciclos do mês

- Mostra, por ciclo:
  - título: a descrição do acordo, no formato do tipo dele (ver "Título por tipo de acordo");
  - subtítulo: a categoria do acordo;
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
  - abrir o acordo, ou a fatura;
  - no vencido sem registro: "Ainda vou pagar" (ou receber) e "Não houve cobrança" (ou recebimento);
  - no dispensado: desfazer a dispensa;
  - na recorrência: desativar e ajustar ou remover uma pausa **(R2)**;
  - no pontual: editar e cancelar.
- Percorre: um mês por vez **(R1)**, pelo vencimento, com busca por nome ou categoria e filtros por tipo de acordo, direção e grupo.
- Estados desta tela:
  - o mês atual traz também os atrasados e os sem registro de meses anteriores **(R1)**;
  - ficam de fora os sem registro que venceram antes do cadastro do acordo ou durante uma pausa **(R2)**;
  - ciclo com lançamento aparece mesmo que o vencimento caia numa pausa **(R2)**.

### Totais do mês

- Mostra: falta pagar, falta receber, já pago e já recebido.
- Mostra à parte: a soma esperada dos sem registro, que fica **fora** dos quatro totais; e quantos ciclos do mês ainda são projetados, que ficam **dentro** deles.
- Os atrasados de meses anteriores entram em "falta pagar" ou "falta receber" do mês atual **(R1)**.
- Busca e filtros não mudam os totais.

### Recorrências desativadas (R2)

- Mostra: descrição, categoria, valor e período da pausa. Inclui as pausas agendadas que ainda não começaram.
- Permite: ativar (ou cancelar a pausa agendada), ajustar o período e abrir a recorrência.
- Percorre: tudo de uma vez. Não depende do mês nem entra nos totais.

### Período da pausa (R2)

- Mostra: a recorrência, o primeiro dia e o último dia (opcional). Antes de salvar, mostra quais vencimentos saem do planner e quais continuam por já terem lançamento.
- Permite: desativar, ajustar e remover a pausa, com datas no passado ou no futuro.
- Estados: último dia antes do primeiro e período que se sobrepõe a outra pausa são recusados.
- Parcelamentos e pontuais não têm pausa.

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
4. Dá para ativar e desativar recorrências pelo planner, e o período da pausa é ajustável. O ajuste do período está em revisão **(R2)**.
5. No desktop, a lista parte da tabela padrão de ciclos: títulos e subtítulos em colunas, sem badges, ações em um botão lateral que abre um menu.
6. Vencimento e situação ficam na mesma coluna.
7. Não há coluna de acordo: o título do ciclo traz a descrição do acordo, no formato de cada tipo (13), e o subtítulo é a categoria.
8. Título e subtítulo são definidos pelo backend. O frontend não recebe escopo nem parâmetro para isso.
9. O pagamento de ciclos vem depois do planner.
10. Nos perfis de recorrência e de parcelamento, a situação também perde a etiqueta e o valor ganha cor, como no planner (28/12/2026, antiga A5).
11. O pontual já nasce lançado, como dívida ou direito. Por isso o cadastro pede a categoria, e dá para cancelar um plano que não aconteceu (28/12/2026, antiga A2). O dono respondeu só "sim" a uma pergunta com duas opções; esta é a leitura da opção recomendada, salvo correção dele.
12. A fatura de cartão aparece como uma linha (28/12/2026: "acho que da de mostrar a fatura").
13. Cada tipo de acordo tem a sua formatação de título. No parcelamento, o número da parcela fica no título, junto com o nome e sem a palavra "Parcela": "Notebook · 3 de 10" (28/12/2026, antiga A6). Vale no desktop e no mobile, porque o título vem pronto do backend (8).

### No protótipo ou nas regras, sem confirmação expressa

Foram apresentadas ao dono, que seguiu adiante sem comentar. Valem até ele dizer o contrário.

14. O planner anda por mês, e o mês atual puxa as pendências de meses anteriores. **Contestada pelo dono (R1).**
15. "Não registrada" fica fora dos totais, com o valor esperado como referência.
16. A pausa vale pelos **vencimentos** que caem nela, e não pelo início do ciclo. **Em revisão (R2).**
17. As desativadas ficam em um grupo próprio, no fim da lista.
18. O desktop não tem janela de detalhe. No mobile, o toque abre a gaveta do ciclo.
19. O ícone da linha é o do acordo, e não o da situação.

## Em revisão

O dono questionou estes pontos em 28/12/2026. As falas são dele. A leitura ainda precisa da confirmação dele, e nenhuma regra foi reescrita.

| # | O que ele disse | Leitura | Falta confirmar |
| --- | --- | --- | --- |
| R1 | "por que ele iria pegar coisas de fora do periodo planejado??" e "apenas se eu pegar o trimestre janeiro, fevereiro e março é que ele deveria fazer isso nao??" | O planner mostra só os ciclos do período escolhido, que pode ser maior que um mês, e não puxa pendências de fora dele. | Se os atrasados **já lançados** de antes do período ganham algum aviso. |
| R2 | "isso nao é um boleano hoje no sistema??" e "isso seria só pra ativar e desativar recorrencias entende??" | Ativar e desativar é só isso, sem período de pausa. | Se fica mesmo sem período. Em 27/12/2026 ele disse que "o periodo ainda precisa ser ajustavel". |

Se a leitura valer:

- **R1** muda as decisões 14 e 2 (o "horizonte" passa a ser o período escolhido), os totais, os casos de borda e as regras `DIR-DOM-042` e `DEC-033` (item 3). O cálculo de horizonte já tem trimestre e ano; falta o de um mês.
- **R2** retira a tabela de pausas, a migração, a feature de pausa e a A4, e muda a `DIR-DOM-013`, a `DIR-DB-013`, a `DIR-DOM-042` e a `DEC-033` (item 2). `Agreement.isActive` já existe, e `set-recurrence-active` continua como está. Efeito a aceitar: o sistema não guarda quando a recorrência ficou desativada. Depois de reativada, os vencimentos daquele intervalo aparecem como "Não registrada" para quem abrir um período que os inclua.

## Em aberto

Cada item muda o contrato ou uma tela que já existe.

| # | Pergunta | Recomendação | O que muda |
| --- | --- | --- | --- |
| A1 | Os pontuais têm domínio próprio, separado de recorrências? | Sim, só com o que é da entidade. O pontual é um acordo, e a parte de acordo continua em `domain/agreements`. Ver "Pontual e acordo". | Onde moram o cadastro e a edição do pontual. |
| A3 | O planner precisa mostrar as parcelas que estão dentro da fatura? | Não. O que se paga é a fatura, e "Abrir fatura" leva ao perfil do cartão no período dela, que já existe e lista as parcelas entre os lançamentos (conferido no código em 28/12/2026). A linha única da fatura já está decidida (12). | Contrato da fatura e gaveta do mobile: sem lista de parcelas. O protótipo que as mostrar fica desatualizado. |
| A4 **(suspensa pela R2)** | O "Desativar" do perfil da recorrência também abre o período da pausa? | Sim, para funcionar igual nos dois lugares. | Perfil: hoje a ação é direta, e a `DIR-UX-001` a cita como exemplo de alternância sem formulário. |
| A7 | "Ainda vou pagar" pede o valor? | Sim, já preenchido com o esperado. A própria `DIR-DOM-042` diz que o valor pode ter mudado, e o protótipo lança o esperado sem perguntar. | Uma etapa a mais nessa ação. |

### Título por tipo de acordo

O código já formata o título por tipo, mas só para o perfil, onde o nome do acordo está no topo da tela. No planner, o nome precisa entrar no título. A coluna "No planner" é proposta, exceto o formato do parcelamento, que o dono definiu (13).

| Tipo | Hoje, no perfil | No planner |
| --- | --- | --- |
| Parcelamento | "Parcela 3 de 10" (`toInstallmentCycle`) | "Notebook · 3 de 10" |
| Recorrência | "Dezembro 2026" na mensal, "07/12 - 13/12/2026" na semanal, "2026" na anual (rótulo do motor de ciclos) | "Aluguel". O período não entra: o vencimento está na coluna ao lado. |
| Fatura | "Dezembro 2026" (`toCardInvoiceCycle`) | "Fatura Nubank" |
| Pontual | não há perfil; o motor de ciclos usa a data de vencimento | "Conserto do carro" |

Os perfis não mudam. O planner monta o próprio título no backend, por tipo, no mesmo campo `title` do `CycleListItem` (`DIR-ARQ-013`). A busca por nome usa o nome do acordo, e não o título montado.

### Pontual e acordo

O dono perguntou (28/12/2026) se o pontual não é um acordo e quanto de recorrências e parcelamentos iria para acordos. Leitura do código na mesma data, sem alterá-lo:

**É um acordo, como a recorrência, o parcelamento e o cartão.** `domain/agreements` guarda o contrato que os quatro usam e não sabe quem o usa. Ele não importa outro domínio (`DEC-025`), então não pode guardar categoria nem a situação de cada tipo.

| Parte | Onde está | O que fazer |
| --- | --- | --- |
| Criar o contrato, valor vigente, prazos com data de vigência, reajuste, regra de baixa | `agreements` | Nada. Já aceita frequência única. |
| Montagem do contrato da recorrência (`buildAgreementCreate`) | `recurrences`, repetindo `buildNewAgreement` | Trocar pela de `agreements`. Cartão e parcelamento já a usam. |
| A pagar ou a receber → tipo da conta (`toBalanceType`) | `recurrences` | Vai para `agreements`: recorrência e pontual usam igual. |
| Validação de dia e mês por frequência | `agreements` e, repetida, no formulário de `recurrences` | Pode ficar uma só, em `agreements`. Não é necessária para o pontual. |
| Ciclo de conta a pagar ou a receber → linha da lista (`toRecurrenceCycleItem`) | `recurrences` | Vai para `cycles`, porque o pontual usa igual. |
| Subcategoria do acordo | repetida nos mappers de `recurrences` e `installments` | Vai para `categories`. |
| Contas em atraso | `movements` | Nada. Já inclui os pontuais. |
| Próximo vencimento, ativa ou desativada, frequência | `recurrences` | Fica: só existe com repetição. |
| Divisão em parcelas, cartão, fatura, progresso, consolidação | `installments` | Fica. |

**No domínio do pontual ficam:** cadastro, edição, cancelamento, leitura e situação. Também fica o lançamento que nasce com ele, como o parcelamento já faz com as parcelas.

**Alternativa descartada:** pôr o pontual dentro de `agreements`. O domínio base passaria a conhecer categoria e um dos seus usuários, contra a `DEC-025`.

**Ao criar o pontual, ajustar também:**

- o vínculo de conta a pagar ou a receber no extrato (`domain/movements/ui/themes/account-link.ts`) sempre abre a página da recorrência, que não encontra pontuais;
- o ajuste de prazos (`normalizeDeadlines`) recusa frequência única, então mudar a data do pontual precisa de regra própria.

As mudanças da tabela são feitas junto com o domínio do pontual, quando surge o segundo uso, e não antes.

## Para a etapa de contrato

### Pré-condições

| Pré-condição | Estado em 27/12/2026 |
| --- | --- |
| Regras do planner na branch de trabalho | **Falta juntar.** Estão só em `claude/project-thread-3vdubo`. |
| `CycleListItem` com o que o planner mostra | **Falta.** Não tem subtítulo, acordo nem direção. É contrato comum: muda antes, em trabalho próprio, junto com os perfis e a escolha de fatura nas operações. A5 já respondida: vale para o planner e para os perfis. |
| Regra que permita o subtítulo pronto | **Falta ajustar.** O comentário do `CycleListItem` diz que ele não carrega subtítulo pronto. A decisão 8 prevalece, e o texto precisa acompanhar. A `DIR-ARQ-013` já manda o rótulo vir do contexto, no backend. |
| Situação "Dispensada" | **Falta no código.** Existe só na regra. |
| Domínio dos pontuais | **Falta.** Depende da A1, e é o ciclo de entidade nova. |
| Navegação por período | Existe (`MacroHorizonInfo`). O horizonte de um mês ainda não. O período do planner está em revisão (R1). |
| Tabela e lista de ciclos | Existem (`CycleTable`, `CycleList`). |

### Divisão em features

| Feature | O que cobre | Pode começar |
| --- | --- | --- |
| `agreements-planner` | ciclos do mês, totais e desativadas | depois da R1, da R2 e do ajuste do `CycleListItem`; o mock já pode trazer pontuais |
| pausa da recorrência **(R2)** | desativar, ajustar, remover, ativar e a prévia dos vencimentos | depois da R2; decide o destino de `set-recurrence-active` |
| ciclo sem registro | "Ainda vou pagar", dispensar e desfazer | depois da A7 |
| acordo pontual | criar, editar e cancelar | depois do domínio dos pontuais |

Os nomes das três últimas ficam para a etapa de contrato (`DIR-ARQ-017`).

### Casos de borda a levar ao checkpoint

| Caso | Proposta |
| --- | --- |
| Ciclo pago em parte | "Falta pagar" soma o restante, e "já pago" soma o que foi pago. O protótipo não tem esse caso. |
| Fatura sem compras | Não aparece: não há o que pagar, e a `DIR-DOM-042` já a exclui das pendências. |
| Acordo arquivado com ciclo no mês | Sai da lista (`DIR-UX-008`). Efeito a confirmar: o que foi pago nele também sai de "já pago". |
| Recorrência semanal | Várias linhas com o mesmo nome no mês. O ciclo se identifica pelo acordo e pelo início, nunca pelo nome. |
| Ativar no mesmo dia em que desativou | A pausa é removida, porque terminaria antes de começar. **(R2)** |
| Mês passado ou futuro | Mostra só os ciclos daquele mês. As pendências antigas aparecem apenas no mês atual. **(R1)** |

### Limites dos dados

Nomes de até 100 caracteres (no parcelamento, o corte do título não pode esconder o número da parcela), valores de sete dígitos ou mais e vários acordos vencendo no mesmo dia.
