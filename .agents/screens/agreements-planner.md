# Planner de acordos (`agreements-planner`)

> **Situação:** design concluído pelo dono em 28/12/2026 e comparado com este arquivo e com o código no mesmo dia. Sem perguntas em aberto. É a entrada da etapa de contrato (`.agents/workflows/define-screen-contract.md`).
> **Protótipo:** [Planner de acordos](https://claude.ai/artifact/MSBbsjwKVRxUPrU7xSWuG5), página "Protótipo atual", desktop e mobile. As páginas "Direções" e "Lateral" são histórico. Onde o protótipo e este arquivo divergirem, vale este arquivo.
> **Regras:** `DEC-033`, `DIR-DOM-013`, `DIR-DOM-018`, `DIR-DOM-037` e `DIR-DOM-042`, corrigidas em 28/12/2026 e presentes na `feat/planner`, a branch desta tela.

Tela onde a pessoa resolve os ciclos de **todos** os acordos: recorrências, parcelamentos e pontuais (pagamentos planejados e recebimentos esperados). O perfil de cada acordo mostra o histórico; o planner mostra o que falta resolver.

Ela serve para três coisas, pedidas pelo dono: ver as contas a pagar e a receber de um período; ativar e desativar a projeção de recorrências; e calcular o impacto de uma sequência de liquidações.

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
  - **Concluídos:** pagos, recebidos, dispensados e transferidos (42).
  - no mobile, o título do grupo é a faixa de `MobileListSection`, a mesma do dia no extrato, com a quantidade ao lado e sem espaço entre os grupos; em Concluídos, o abrir e fechar fica na faixa.
- Fatura de cartão é um ciclo só. As parcelas que caem nela não aparecem no planner, nem na linha nem na gaveta do mobile: quem quiser vê-las usa "Abrir fatura" (24). Parcelas mês a mês, pagas pela carteira, são ciclos próprios.
- Permite, conforme o ciclo:
  - abrir a recorrência, o parcelamento ou a fatura; o pontual não tem essa ação, porque não tem página;
  - no vencido sem registro: "Ainda vou pagar" (ou receber) e "Não houve cobrança" (ou recebimento);
  - no dispensado: desfazer a dispensa;
  - no ciclo com pagamento, mesmo em parte ou atrasado: "Desfazer pagamento", com confirmação;
  - na recorrência: desativar, com ação direta;
  - no pontual: editar e cancelar.
- Percorre: o período escolhido, pelo vencimento, com busca por nome ou categoria e filtros por tipo de acordo, direção e grupo.
- O período abre no mês atual e pode ser qualquer intervalo com início e fim. Há atalhos: este mês e próximos 30, 60 e 90 dias. Avançar e voltar anda um mês ou, num intervalo próprio, a mesma quantidade de dias.
- Estados desta tela:
  - só entram ciclos que vencem no período escolhido. Atrasados de antes dele não aparecem nem geram aviso (38);
  - ficam de fora os sem registro que venceram antes do cadastro do acordo;
  - recorrência desativada só mostra ciclos com lançamento (`DIR-DOM-013`).

### Totais do período

- Mostra: falta pagar, falta receber, já pago e já recebido.
- Mostra à parte: a soma esperada dos sem registro, que fica **fora** dos quatro totais; e quantos ciclos do período ainda são projetados, que ficam **dentro** deles.
- Ciclo de recorrência ou pontual sem valor definido aparece como "Sem valor" e não soma. O total diz quantos ficaram de fora ("+ 2 contas sem valor"), e eles não podem ser simulados (53, 54).
- Atrasados de antes do período não entram nos totais.
- Busca e filtros não mudam os totais.

### Recorrências na projeção

- Mostra: todas as recorrências não arquivadas, ativadas ou não, com nome, direção, valor e frequência; e quantas estão ativas ("5 de 6").
- Permite: ligar e desligar cada uma, com efeito imediato na lista e nos totais. É o ativa/desativada da recorrência, e vale no app todo (40).
- Percorre: tudo de uma vez. Não depende do período nem dos filtros.

### Simulação

- A pessoa escolhe ciclos e vê o efeito de liquidá-los. Nada é gravado.
- Mostra:
  - a diferença entre o que entra e o que sai, o total a receber e o total a pagar dos escolhidos;
  - quantos ciclos foram escolhidos, porque a lista da tela já os mostra marcados. Os que estão fora dela, de outro período ou escondidos pelo filtro, ficam em uma linha fechada, que abre para tirá-los um a um (49);
  - só se a pessoa pedir, os saldos (44): quanto a soma das carteiras tem hoje e com quanto ficaria, a partir de qual o saldo fica negativo e, antes e depois, a dívida do cartão e a conta de cada cobrança (45);
  - por conta e categoria, sempre: quanto os escolhidos mudam em cada cartão, pessoa e categoria (46) e os lançamentos que formam o valor, separando **lançado** de **previsto**.
- Permite: marcar e desmarcar ciclos, um a um ou o grupo todo, e limpar.
- Percorre: os ciclos escolhidos, que podem ser de períodos diferentes: trocar o período não desfaz a escolha.
- Estados desta tela:
  - pagos, dispensados e transferidos não podem ser escolhidos;
  - o sem registro pode, com o valor esperado;
  - na fatura, a conta afetada é o cartão, cuja dívida diminui. As compras dela já contaram nas categorias e não somam de novo;
  - a carteira de cada pagamento não é conhecida antes dele, por isso o saldo é o da soma das carteiras.

### Marcar lançamento

- Nas telas, o acordo pontual é um **lançamento marcado** (`DEC-040`); nas regras e no código, continua sendo o acordo pontual.
- "Marcar lançamento" abre a **operação** com a opção de mesmo nome ligada (`DEC-035`). Não há formulário próprio: as etapas são as do lançamento simples, e a mesma opção aparece em qualquer lançamento.
- Pergunta: direção (pagamento planejado ou recebimento esperado), descrição e data prevista. A data pode ser passada: o acordo nasce atrasado.
- A **categoria** é opcional (`DEC-039`): a pílula "Escolher categoria" aparece a partir da descrição, e só com ela ligada a categoria vira etapa. Sem ela, é pedida em "Marcar pagamento" e fica gravada no acordo. Quem já escolheu a categoria antes de ligar "Marcar lançamento" não a perde. A mesma pílula existe na criação e na edição da recorrência e na edição do pontual.
- Nada é lançado ao criar: a conta nasce com o pagamento, e até lá a dívida é a do contrato (`DEC-039`).
- O **meio de pagamento** segue o mesmo padrão, com a pílula "Escolher meio de pagamento" (`DEC-039`). Só sugere: vem marcado em "Marcar pagamento" e não movimenta nada antes disso.
- O **valor** também, com a pílula "Definir valor" (`DEC-043`): sem ele, o lançamento aparece como "Sem valor", fora da soma, e o valor é informado em "Marcar pagamento".
- Permite: criar, editar e cancelar. Editar muda descrição, data, categoria, meio de pagamento e valor, numa janela só no computador e numa etapa por assunto no celular. O valor pode ser tirado enquanto nada foi pago. Com pagamento em parte, ele não desce do já pago; quitado, só mudam a descrição e a categoria. Cancelar é o arquivamento do pontual: não há lista de cancelados nem restaurar (`DEC-036`).
- "Cancelar lançamento", no menu da linha, no detalhe e na gaveta, arquiva a conta, com confirmação, e estorna o que houver lançado. Só aparece sem pagamento nenhum: com pagamento, primeiro "Desfazer pagamento". Não dá para reativar.

## Fora desta iteração

- ~~Registrar pagamento ou recebimento e "Já paguei" / "Já recebi": vêm na etapa seguinte, com as ações do formulário de operações.~~ Desde 30/12/2026, "Marcar pagamento", no menu da linha, no detalhe e na gaveta, abre a operação já com o ciclo. Não aparece no ciclo concluído nem no acordo com outra pessoa.
- O pagamento pode ser em parte desde 30/12/2026. "Marcar pagamento" pergunta o meio e depois os valores e a data. Começa com tudo pago; a pessoa pode baixar o valor pago, e o ciclo fica Parcial com o que falta. O valor da conta só muda na recorrência e no pontual ainda sem lançamento; na parcela, lançada ou não, na fatura e no que já foi lançado, a conta é o que falta. Não dá para pagar mais do que a conta. No cartão, o pagamento é sempre do valor todo.
- "Desfazer pagamento" existe desde 30/12/2026, no menu da linha, no detalhe e na gaveta. Estorna juntos todos os pagamentos do ciclo, e cada valor volta para o meio de onde saiu. Na recorrência, no pontual e na parcela mês a mês, a conta que nasceu com o pagamento sai junto (`DEC-045`); na fatura, ela continua em aberto. Não aparece sem pagamento nem no acordo com outra pessoa. O ciclo pago no cartão só se desfaz depois do pagamento da fatura em que caiu, também pelo planner.
- Criar, aceitar, pagar ou confirmar cobranças e rateios: núcleo social. O planner só mostra e simula os que já existem (45, 47).
- Criar recorrência ou parcelamento a partir do planner.
- Simulação por carteira. O pontual já guarda a carteira sugerida (30/12/2026), mas a simulação continua usando a soma das carteiras.
- Gráfico de saldo projetado: foi uma das direções descartadas.
- Aviso de contas atrasadas de antes do período (38).
- Filtros em pílulas nas outras listagens (41).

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
11. ~~O pontual já nasce lançado, como dívida ou direito. Por isso o cadastro pede a categoria.~~ Revista em 01/01/2027 (`DEC-039`): o pontual só é lançado ao pagar, e a categoria é opcional no cadastro. Continua valendo que dá para cancelar um plano que não aconteceu (28/12/2026, antiga A2). O dono respondeu só "sim" a uma pergunta com duas opções; esta é a leitura da opção recomendada, salvo correção dele. O protótipo final mostra "Editar", mas não "Cancelar"; o cancelamento continua valendo.
12. A fatura de cartão aparece como uma linha (28/12/2026: "acho que da de mostrar a fatura").
13. Cada tipo de acordo tem a sua formatação de título. No parcelamento, o número da parcela fica no título, junto com o nome e sem a palavra "Parcela": "Notebook · 3 de 10" (28/12/2026, antiga A6). Vale no desktop e no mobile, porque o título vem pronto do backend (8).
14. O planner mostra só os ciclos do período escolhido, sem puxar pendências de fora dele (28/12/2026: "por que ele iria pegar coisas de fora do periodo planejado??").
15. Com a recorrência desativada, os ciclos sem lançamento somem do planner, e os que têm lançamento continuam (28/12/2026: "isso mesmo").
16. O pontual não tem "Abrir o acordo", porque não tem página (28/12/2026: "por enquanto vai ser isso").
17. Na fatura, o título é o nome do cartão e o subtítulo é "Fatura de {mês de referência}" (28/12/2026).
18. "Ainda vou pagar" pede o valor, já preenchido com o esperado (28/12/2026, antiga A7).
19. O pontual fica em `agreements`, sem domínio próprio, e o lançamento comum aos três tipos fica em `movements` (28/12/2026: "sim", antiga A1). Ver "Pontual e acordo".
25. O período é livre ("ver as contas a pagar e receber em um periodo indeterminado"). Foi lido como qualquer intervalo com início e fim, porque uma recorrência não termina e o total sem fim seria infinito.
26. O planner simula o impacto de uma sequência de liquidações. A diferença, o total a receber e o total a pagar aparecem sem depender de carteira; comparar com as carteiras é opcional ("e quando eu nao quiser vincular a carteiras").
27. Os filtros saem da lateral e viram busca com pílulas que abrem opções. A lateral fica com os resumos. Ver 41.
28. ~~A lateral é organizada em cartões, e não em abas ("vamos manter assim").~~ Substituída pela 48.
29. No mobile, tocar no ícone do ciclo o escolhe para a simulação. Não há botões de atalho no topo. ~~Nem rodapé flutuante.~~ O rodapé da simulação entrou com a 49.
30. As ações da tela são uma lista só, e o contexto esconde as que não cabem ("umas opções somem de acordo com o contexto").
38. O aviso de contas atrasadas de antes do período não entra agora, pelo custo de desenvolvimento (28/12/2026, antiga A8).
39. A tabela e a lista padrão de ciclos ganham a seleção, opcional e desligada por padrão. Os perfis ficam iguais (28/12/2026: "sim", antiga A9).
40. Ligar e desligar a recorrência no planner grava direto no `isActive` (28/12/2026, antiga A10).
41. A busca com filtros em pílulas fica só na listagem do planner. O recurso é feito em um ciclo próprio do frontend, antes da tela (28/12/2026, antiga A11). Ver "Trabalho de frontend antes da tela".
42. Ciclo transferido fica em Concluídos, soma nos totais só o que foi pago e não pode ser simulado (28/12/2026, no checkpoint do contrato).
43. Vale também no mobile desde a 49. No desktop, a simulação não repete a lista de ciclos escolhidos: mostra a contagem, com "Limpar", e avisa dos que estão fora da tabela (28/12/2026: "sim").
44. Na simulação, a diferença (quanto muda) aparece sempre, e o saldo (antes e depois) é opcional, porque quem não controla os saldos com rigor veria um número sem valor (29/12/2026: "a ideia é ter os dois, a diferença e o saldo se eu quiser"). Um interruptor só, "Mostrar saldos", desligado por padrão, vale para as carteiras e para a dívida do cartão. Amplia a 26 e a 33.
45. O planner mostra e simula acordos com outra pessoa (29/12/2026: "pode incluir"). Dependem de regras ainda pendentes de confirmação (`DIR-DOM-030`, `DIR-DOM-031`, `DIR-DB-043`, `DIR-DB-044` e `DIR-DB-047`), e não há escrita de cobrança em produção. O detalhe abaixo é a leitura dessas regras, e não palavra do dono:
    - o ciclo diz para quem se paga ou de quem se recebe, e se o recebimento é registrado junto com o pagamento ou espera confirmação. Nunca mostra carteira ou saldo da outra pessoa;
    - quem paga zera a própria dívida. Se o recebimento espera confirmação, o gasto só entra na categoria depois dela, e a simulação avisa;
    - quem recebe alivia a categoria da compra: é reembolso, e não receita;
    - no repasse, com os dois ciclos escolhidos, o resultado da categoria é zero;
    - editar e cancelar pontual (11) não valem para cobrança.
46. Na simulação, cada categoria e cada pessoa aparecem uma vez, e não por efeito nem por cobrança. O dono estranhou, em 29/12/2026, a categoria repetida e a dívida com o nome da cobrança no título, e depois pediu que a lista seguisse o padrão das listagens do projeto. O formato abaixo ainda não foi validado por ele:
    - a seção "Por conta e categoria" tem os grupos Cartões, Pessoas e Categorias, separados por faixas;
    - a linha segue a lista de recorrências, no desktop, e é um pouco menor no mobile, sem imagem, que custa espaço: nome e um texto curto à esquerda, valor à direita, sem quebrar linha. O texto é "Você paga" (valor negativo), "Você recebe" (positivo), "Resultado", na categoria, ou, no cartão, que não tem sinal, "A dívida diminui" ou "A dívida aumenta" (47);
    - ao abrir, aparecem as cobranças ou os lançamentos, com efeito, previsto ou lançado e vencimento. Com "Mostrar saldos" ligado, o saldo de hoje e o de depois também aparecem: ao abrir, no mobile, e na própria linha, no desktop (48);
    - cobranças no mesmo sentido somam; sentidos opostos com a mesma pessoa nunca se compensam;
    - o que espera a confirmação do recebimento fica fora do resultado, e a linha diz "Aguarda confirmação". Quando o recebimento é registrado (45) só aparece no detalhe do ciclo.
47. Ligação ao backend, em 29/12/2026. O planner não lê cobranças: a simulação percorre os vínculos de baixa (`SettlementRule`, `DIR-DB-050`) e decide pelo tipo da outra conta e pelo espaço dela.
    - sem vínculo, ou com carteira do mesmo espaço: muda a soma das carteiras;
    - cartão do mesmo espaço: a dívida do cartão aumenta e a carteira não muda, o que só acontece ao pagar a fatura;
    - conta a pagar ou a receber do mesmo espaço (repasse): segue para o próximo vínculo;
    - qualquer conta de outro espaço: entra em Pessoas, e o caminho para. O nome é o de quem tem o papel `OWNER` naquele espaço ou, sem dono, o do espaço;
    - ~~a busca é no servidor, uma só para cliques seguidos (300 ms depois do último), para a tela não misturar estados.~~ Desde "Pagar ciclos" (30/12/2026), o servidor entrega as contas de hoje ao começar a simulação e quando os dados mudam, e marcar um ciclo calcula na própria tela, sem esperar.
48. No desktop, a lateral é um painel só, com altura fixa e duas abas no lugar do título, "Resumo" e "Recorrências" (29/12/2026: "vamos fazer estilo drawer usando a label da aba de titulo e com altura fixa"). Substitui a 28 e a 36:
    - não há botão "Simular" nem modo de simulação: as caixas de seleção ficam sempre visíveis, marcar escolhe o ciclo e clicar na linha abre o detalhe, que ocupa o painel inteiro;
    - com ciclos escolhidos, o "Resumo" troca os totais pela simulação; marcar um ciclo volta para ele;
    - com "Mostrar saldos", cada linha mostra o saldo de hoje, o que fica e a mudança, com as carteiras primeiro. A categoria não tem saldo e mostra só o resultado;
    - o rodapé tem a contagem, "N fora desta lista" e "Limpar".
49. No mobile, a simulação fica em um rodapé do lado oposto ao botão "Ações", com a contagem e a diferença, só enquanto há ciclos escolhidos (29/12/2026). Substitui a 36:
    - tocar no rodapé abre a gaveta da simulação; os totais do período continuam no topo da tela;
    - não há "Simular", "Sair" nem "Detalhes": tocar no ícone de um ciclo começa, e tirar o último ou "Limpar" encerra;
    - a gaveta não repete os ciclos escolhidos: mostra a diferença, os saldos, as contas e categorias, a contagem com "Limpar" e a linha dos que estão fora da lista. Quanto sobra depois de cada ciclo deixou de aparecer.
50. O planner é a tela inicial do espaço (29/12/2026: "isso daí vai ser a home do contexto"). Entrar no app e trocar de espaço levam a ele, e ele é o primeiro item do menu.
51. Na simulação, cada tipo de conta tem a sua seção, porque cada um responde a uma pergunta (30/12/2026: "o tipo de informação que eu preciso é diferente pra cada tipo de balance"). Substitui o texto das linhas e a seção "Por conta e categoria" (46), o formato das linhas no desktop (48) e a ordem da gaveta (49). A seção só aparece quando tem linha:
    - **Carteiras** (quanto sobra): a soma das carteiras, com o saldo de hoje e a mudança com sinal. O aviso de saldo negativo fica dentro dela, só com "Mostrar saldos";
    - **Cartões** (quanto limite fica: "e nao vale mais a pena colocar ali o novo limite??"): "Libera R$ X" ou "Usa R$ X" abaixo do nome e, à direita, o que fica disponível, com a legenda "Limite disponível". Acima do limite, o valor é o excesso, com a legenda "Acima do limite". A conta é a da tela de cartões (`cardBalance`): desconta a dívida inteira, com as parcelas futuras já lançadas, e não só a fatura atual. Cartão sem limite cadastrado (zero) ou arquivado mostra a dívida: "Diminui R$ X", "Aumenta R$ X" e "Dívida depois";
    - **Pessoas** (quem ainda deve a quem): "Você deve" ou "Deve a você", com o que fica em aberto, ou "Quitado", com "Você devia" ou "Devia a você". Com "Mostrar saldos" ligado, nenhum valor da linha leva sinal. O valor soma tudo o que está em aberto com a pessoa naquele sentido, e não só as cobranças escolhidas (52);
    - **Categorias** (quanto entra ou sai): só o resultado, com sinal;
    - com "Mostrar saldos" desligado, as mesmas seções mostram só a mudança: "Mudança no saldo", "Libera limite", "Usa limite", "Você paga" e "Você recebe";
    - nas pessoas, com "Mostrar saldos" desligado, o valor é o dinheiro que se move, com o sinal e a cor das Categorias: "Você paga", com menos e em vermelho; "Você recebe", com mais e em verde (01/01/2027; antes, "Você deve menos" e "Deve menos a você", os dois em verde e sem sinal). No extrato da linha, os ciclos seguem o mesmo sentido, com os saldos ligados ou não, e a mudança da dívida ("Diminui R$ X") fica sem cor, para o mesmo pagamento não aparecer em verde e em vermelho (provisório, sem confirmação do dono). O ciclo previsto não muda o que está em aberto: fica sem sinal e sem cor;
    - nos cartões e nas pessoas, a mudança em palavras fica abaixo do nome, e à direita só o valor ou "Quitado", com uma legenda pequena, para o nome ter mais largura ("o diminui deixa o titulo dos cartoes mais truncado");
    - a cor segue o significado, e não o sinal, e nunca aparece sem palavra ou sinal;
    - no mobile, cada seção é uma caixa com o rótulo fora ("vamos fazer cada sessao ser um container"), "Mostrar saldos" fica no Resumo, e a linha empilha outra gaveta, como nos filtros, em vez de abrir no lugar. "N fora desta lista" também. No desktop, as seções são faixas e a linha abre no lugar;
    - a gaveta empilhada e a linha aberta mostram a conta inteira (hoje, mudança, depois e, no cartão, a dívida total depois) e os ciclos.
52. **Provisório, aguardando o dono** (30/12/2026): o que conta como em aberto com uma pessoa, na simulação. Não havia esse cálculo no projeto:
    - conta tudo o que já foi lançado e não foi pago, de qualquer data, mesmo fora do período e dos escolhidos. Assim "Quitado" só aparece quando não sobra nada com a pessoa naquele sentido;
    - o ciclo previsto não conta. Escolhê-lo mostra "não muda", e o ciclo aparece como "Ainda não lançada • Previsto";
    - o pagamento que o credor ainda não confirmou continua em "Deve a você", como na `DIR-DOM-030`, também pendente de confirmação;
    - cobrança arquivada fica fora, como no resto do planner;
    - a alternativa era somar também o previsto do período, com um total que mudaria conforme o período aberto.
53. Recorrência pode não ter valor definido (01/01/2027: "vamos mostrar como sem valor, mas isso nao faz com que, as que tenha valor, deixem de poder ser editadas no processo de pagto"). O ciclo aparece sem número, fora da soma, e o valor é informado ao pagar. Quem tem valor continua com o valor da conta editável no pagamento (`DEC-042`).
54. O pontual também pode não ter valor (01/01/2027: "Marcar lançamento tambem ficaria com o valor opcional"). Vale a 53; vencido, ele continua Atrasado (`DEC-043`).

### No protótipo ou nas regras, sem confirmação expressa

Foram apresentadas ao dono, que seguiu adiante sem comentar. Valem até ele dizer o contrário.

20. "Não registrada" fica fora dos totais, com o valor esperado como referência.
21. ~~As desativadas ficam em um grupo próprio, no fim da lista.~~ Substituída pela 31.
22. ~~O desktop não tem janela de detalhe.~~ Substituída pela 32. No mobile, o toque abre a gaveta do ciclo.
23. O ícone da linha é o do acordo, e não o da situação.
24. O planner não mostra as parcelas que estão dentro da fatura (antiga A3). "Abrir fatura" leva ao perfil do cartão no período dela, que já existe e as lista entre os lançamentos. O protótipo final ainda mostra as parcelas e as "Compras à vista" no detalhe: vale este item.
31. Todas as recorrências ficam em uma lista: na lateral do desktop, em uma aba (48), com valor, interruptor e o atalho "Ver todas as recorrências"; no mobile, a mesma lista em uma gaveta (28/12/2026; o dono rejeitou caixas de marcar para ligar e desligar). Ela substitui o grupo de desativadas.
32. No desktop, clicar na linha abre o detalhe do ciclo na lateral, no lugar das abas (48). O menu da linha continua.
33. A comparação com as carteiras começa desligada e usa a soma de todas. Desde 29/12/2026, o mesmo interruptor mostra também a dívida do cartão (44).
34. Os atalhos de período são este mês e próximos 30, 60 e 90 dias.
35. A escolha dos ciclos continua ao trocar o período. Pagos e dispensados não podem ser escolhidos.
36. ~~No desktop, "Simular" fica no cartão dos totais e as caixas de seleção só aparecem durante a simulação. No mobile, "Simular" e "Recorrências na projeção" ficam na gaveta "Ações".~~ Substituída pela 48, no desktop, e pela 49, no mobile. "Recorrências na projeção" continua na gaveta "Ações".
37. No mobile, a busca fica dentro da gaveta de filtros.

## Em aberto

Nada. As quatro últimas perguntas (A8 a A11) foram respondidas em 28/12/2026 e são as decisões 38 a 41.

## Detalhe das decisões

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
| Lançar a despesa ou a receita de um ciclo na categoria (`ACCRUAL`) | Existe (`buildSingleInstallmentEntries`), só para o sentido a pagar | Não existe; é o "Ainda vou pagar" | Nasce com o pagamento (`DEC-039`) | `movements`, dono do razão, ao lado de `buildDirectEntry`, nos dois sentidos. |
| Desfazer o lançamento (`REVERSAL`) | Existe, escrito duas vezes (`changeCard` e `adjustValues`) | Não existe | Não existe; é o cancelamento | `movements`. |
| Mudar o valor lançado (estorno e lançamento novo) | Existe (`adjustValues`) | Não existe | Não existe; é a edição | `movements`. |
| Resolver ou criar a categoria | Feature usa `categories` | Igual | Igual | `categories`, como hoje. |
| Repetição, próximo vencimento, ativar e desativar | não tem | `recurrences` | não tem | Fica. |
| Divisão, cartão, fatura e progresso | `installments` | não tem | não tem | Fica. |

**O que sobra só do pontual:** o formulário (direção, nome, valor, data e categoria), a condição de cancelar (por exemplo, recusar se já houve pagamento) e a mudança da data. Ele não tem página, listagem nem situação próprias. Isso cabe nas features de criar, editar e cancelar, e não justifica uma pasta em `domain/`.

**Por que não um domínio próprio:** a primeira recomendação dizia que `agreements` precisaria conhecer a categoria. Não precisa: a feature resolve a categoria em `categories`, e a conta guarda só a ligação. "Acordo de ciclo único" também é uma característica do contrato, e não de quem o usa (`DEC-025`, `DEC-026`).

**Quando rever:** se o pontual ganhar página, listagem ou regra própria.

**O que muda no código, na etapa do pontual:**

- `movements` ganha lançar, estornar e trocar o valor de um ciclo. O repositório dele hoje só grava lançamento direto. O parcelamento passa a usar o mesmo, depois que a branch de arquivamento dele (`claude/project-thread-59m9ms`) for juntada, porque ela também altera esse repositório.
- `agreements` ganha a gravação da conta com o contrato e a conversão de "a pagar / a receber" no tipo da conta (`toBalanceType`, hoje em `recurrences`). A recorrência passa a usar `buildNewAgreement`, que ela repete.
- O ciclo de conta a pagar ou a receber como linha da lista (`toRecurrenceCycleItem`) vai para `cycles`.
- O ajuste de prazos (`normalizeDeadlines`) recusa frequência única, então a mudança de data do pontual precisa ser tratada.
- ~~O vínculo do extrato (`account-link.ts`) sempre abre a página da recorrência, que não encontra pontuais.~~ Desde 30/12/2026, o pontual aparece só como texto.

## O que o design supõe e o que existe hoje

Conferido no schema e no código em 28/12/2026, de novo depois do design final. **Nada aqui exige campo, tabela ou migração**.

| O design supõe | Hoje | O que exige |
| --- | --- | --- |
| Ciclos de todos os acordos juntos | A agregação lê **uma conta por vez** (`CycleAggregationPrismaFetcher`), e o parcelamento tem consulta própria (`listParcelsStatus`), também um por vez | Leitura nova, para vários acordos |
| Situação Paga, Parcial e "já pago / já recebido" | A leitura calcula, mas **nenhuma tela grava pagamento** (`SETTLEMENT`); só o seed tem | Escrita, na etapa de pagamento. Até lá, com dados reais, esses totais ficam em zero e "Concluídos" só tem dispensados |
| Recorrência Atrasada ou Pendente | **Nenhuma tela lança a despesa da recorrência** (`ACCRUAL`); só o parcelamento lança | "Ainda vou pagar" será a primeira. Até ela existir, toda recorrência vencida aparece como "Não registrada". **Feito** em 01/01/2027: `features/record-cycle-bill` |
| Valor esperado no vencido sem registro | A consulta calcula, mas devolve zero | Mudança de leitura |
| "Não houve cobrança" e desfazer | O banco aceita ajuste de valor zero. Nenhuma tela grava ajuste, e a situação "Dispensada" não existe (hoje sairia como "Aberta") | **Feito** em 01/01/2027: `features/waive-cycle` e a situação `WAIVED` |
| Criar, editar e cancelar pontual | O schema aceita (`frequency = ONCE`), e o motor gera o ciclo único. Não há tela nem ação. O estorno só existe dentro do parcelamento | Ações novas |
| "Abrir o acordo" no pontual | **Não existe página** de pontual | Nada: a ação fica de fora (16) |
| Subtítulo com a categoria | Existe em recorrência e parcelamento. **Fatura não tem categoria** | Nada além do contrato: a fatura usa "Fatura de {mês}" (17) |
| Título e subtítulo prontos, direção, tipo e ícone do acordo | O `CycleListItem` já leva tudo isso (`subtitle`, `direction` e `agreement`) | Só montar os textos do planner, por tipo |
| Período de um mês, como padrão | O cálculo tem trimestre, ano e 12 meses corridos | Mudança de código |
| Período livre | Existe no seletor e no cálculo (`HorizonNavigator`, `resolveCycleHorizon`) | Nada |
| Atalhos de período | Não existem | Peça nova no seletor |
| Avançar e voltar um intervalo próprio | Existe no perfil da recorrência (`use-cycle-filters`), que desloca o intervalo pelo número de dias | Reaproveitar: hoje está dentro da feature do perfil |
| Fora os vencidos antes do cadastro | `Agreement.createdAt` existe | Filtro na leitura |
| Busca, filtros e totais do período | Não existem para vários acordos | Leitura nova |
| Ligar e desligar a recorrência | Existe (`Agreement.isActive`, `set-recurrence-active`). O efeito hoje é só na listagem e no cartão do perfil: a lista de ciclos do perfil continua projetando a desativada | Filtro na leitura do planner |
| Interruptor de cada recorrência | `RecurrenceSummary.isActive` é calculado: fica falso também na que ainda não começou e na que já terminou, e ligar essas não teria efeito | O contrato leva o valor gravado (40) |
| Lista de todas as recorrências, sem página | A listagem é paginada | Leitura nova |
| Escolher ciclos na tabela e na lista (39) | Existe: prop `selection` da `CycleTable` e da `CycleList` (`CycleSelection`) | Nada nos componentes; a tela guarda a escolha |
| Lançamentos de cada ciclo escolhido, por conta e categoria | Não existe. A leitura do ciclo devolve só somas, e o extrato lê uma conta por vez | Leitura nova, só dos ciclos escolhidos |
| Lançamentos previstos | Não existem como dado. Saem do valor esperado e da categoria do acordo | Cálculo na leitura, sem gravar |
| Soma das carteiras | `listActiveWallets` traz as ativas com saldo | Só somar |
| Dívida do cartão antes e depois (44) | O saldo da conta do cartão já é apurado para o limite usado (`cardBalance`) | Só ler o saldo dos cartões das faturas escolhidas |
| Carteira de um pagamento futuro | Nenhum acordo guarda. A `SettlementRule` aceitaria, mas só o parcelamento no cartão a grava | Nada agora (33) |
| Busca com pílulas (41) | Há `SearchInput` e `Popover`; as outras telas filtram por lateral, janela ou gaveta | Componente novo |
| Ações que somem pelo contexto | Existem (`hidden` recebe o contexto) | Nada |
| Abrir recorrência, parcelamento e fatura | Existem | Nada |

### O que o documento pede e o design não mostra

Não bloqueia o contrato. Onde não há observação, vale este arquivo.

| Ponto | Situação no protótipo |
| --- | --- |
| Cancelar o pontual (11) | Só há "Editar". Entra com a feature do acordo pontual. |
| Abrir a recorrência a partir da lista de interruptores | Não há atalho. Abre-se pela linha de um ciclo; a desativada sem ciclos no período, só pela tela de recorrências. |
| Ciclo pago em parte e ciclo transferido | Nenhum exemplo, nem na lista, nem nos totais, nem na simulação. |
| Sem registro e projetados, os dois à parte dos totais | Aparece uma nota só: a dos projetados some quando há sem registro. |
| Parcelas fora do detalhe da fatura (24) | O detalhe ainda as mostra no mobile, e mostra "Compras à vista" nos dois. |
| Período sem nenhum ciclo | O texto é o de busca sem resultado, que manda ajustar os filtros. |
| Nenhuma recorrência cadastrada; carregamento; falha | Não desenhados. Seguem os padrões do app (`DIR-UX-003`, `DIR-UX-005`). |

## Para a etapa de contrato

### Pré-condições

| Pré-condição | Estado em 28/12/2026 |
| --- | --- |
| Regras do planner na branch de trabalho | **Pronto.** Estão na `feat/planner`, a branch desta tela. |
| `CycleListItem` com o que o planner mostra | **Pronto.** No ciclo sem registro, o valor esperado vem em `amount`, com `remaining` zero. Os perfis já perderam a etiqueta e ganharam cor no valor. |
| Regra que permita o subtítulo pronto | **Pronto.** O comentário do `CycleListItem` já diz que título e subtítulo chegam prontos. |
| Situação "Dispensada" | **Pronto** (01/01/2027). O cálculo do banco a produz (`WAIVED`). |
| Cadastro do pontual | **Falta.** Usa `agreements` e a mecânica de lançamento em `movements`. |
| Navegação por período | Existe (`MacroHorizonInfo`), com intervalo livre. O horizonte de um mês ainda não. |
| Tabela e lista de ciclos | Existem (`CycleTable`, `CycleList`), com seleção opcional (39). |

### Divisão em features

| Feature | O que cobre | Pode começar |
| --- | --- | --- |
| `agreements-planner` | ciclos do período, totais, recorrências na projeção, ligar e desligar (já existe em `set-recurrence-active`) e simulação | já; o mock já pode trazer pontuais |
| `record-cycle-bill` e `waive-cycle` | "Ainda vou pagar" (valor e, se faltar, categoria), dispensar e desfazer | **feito** (01/01/2027) |
| acordo pontual | criar, editar e cancelar | depois da mecânica de lançamento em `movements`, que o ciclo sem registro também usa |

O nome da última fica para a etapa de contrato (`DIR-ARQ-017`).

### Trabalho de frontend antes da tela

Não faz parte do contrato, e o contrato não espera por ele. São dois trabalhos próprios, cada um com a sua aprovação:

1. **Filtros em pílulas (41).** O que o dono pediu:
   - um recurso de filtragem com estrutura **declarativa**, no estilo dos formulários (`components/form`) e das ações (`components/actions`): a tela descreve os filtros, e o recurso os monta;
   - componente mais personalizado do que esses dois, com **flexibilidade nos popovers**: o conteúdo de cada um pode variar conforme o filtro;
   - um padrão definido antes de ser usado, começando só pela listagem do planner.

   Do design: busca acima da lista e as pílulas Tipo, Direção e Situação. Das regras: o recurso é global e não conhece o domínio (`DIR-FE-031`), e os filtros ficam no endereço (`DIR-UX-007`). A definir nesse ciclo: o formato da declaração e como ele serve ao mobile, onde o design usa uma gaveta.
2. **Seleção de ciclos (39).** `CycleTable` e `CycleList` aceitam a seleção como opção. Quem controla é a tela, porque a escolha passa por grupos e períodos diferentes, e algumas linhas não podem ser marcadas (pagas e dispensadas). No mobile, o ícone da linha marca o ciclo (29). **Feito em 28/12/2026:** prop `selection` (`domain/cycles/ui/types/cycle-selection.ts`). Com `isActive` falso, só o ícone do mobile escolhe, e a tela liga a seleção ao receber o `onChange`.

### Casos de borda a levar ao checkpoint

| Caso | Proposta |
| --- | --- |
| Ciclo pago em parte | "Falta pagar" soma o restante, e "já pago" soma o que foi pago. O protótipo não tem esse caso. |
| Fatura sem compras | Não aparece: não há o que pagar, e a `DIR-DOM-042` já a exclui das pendências. |
| Acordo arquivado com ciclo no período | Sai da lista (`DIR-UX-008`). Efeito a confirmar: o que foi pago nele também sai de "já pago". |
| Recorrência semanal | Várias linhas com o mesmo nome no período. O ciclo se identifica pelo acordo e pelo início, nunca pelo nome. |
| Simular ciclo pago em parte | Usa o restante, e não o valor cheio, como o protótipo faz. |
| Simular fatura junto com parcela mês a mês | Somam sem repetir: a parcela que está na fatura não é um ciclo do planner. |
| Ciclo escolhido que deixa de existir | Ao desligar a recorrência, os ciclos dela sem lançamento saem também da simulação, como no protótipo. |
| Carteira arquivada | Fica fora da soma: a leitura traz só as ativas. |
| Recorrência que ainda não começou ou já terminou | A confirmar se aparece na lista de interruptores. Proposta: a futura aparece, pelo valor gravado; a terminada, não. |
| Muitos dias no período | Definir um tamanho máximo. Hoje o intervalo livre não tem limite, e a leitura cobre todos os acordos. |
| Recorrência reativada | Os vencimentos do intervalo parado aparecem como "Não registrada" se o período escolhido os incluir, porque o sistema não guarda quando ela ficou desativada. "Não houve cobrança" os resolve. |

### Limites dos dados

Nomes de até 100 caracteres (no parcelamento, o corte do título não pode esconder o número da parcela), valores de sete dígitos ou mais e vários acordos vencendo no mesmo dia.
