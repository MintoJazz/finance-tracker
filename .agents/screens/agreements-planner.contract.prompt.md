# Prompt: contrato de dados do planner de acordos

> Copie o conteúdo abaixo da linha para o agente de código, aberto na raiz do repositório.
> Use na branch `feat/planner`, que já tem o ajuste da linha padrão de ciclos (`CycleListItem`), o documento do planner e as regras da `DEC-033`. O próprio agente confere isso e para se faltar algo.

---

Execute a etapa de contrato da tela **planner de acordos**, na feature `features/agreements-planner`. O resultado é o contrato de dados e um mock, entregues pela `factory.ts` da feature. Não é a tela, nem a ligação com o banco.

Trabalhe em duas fases. Na primeira, só leia e apresente o checkpoint. **Não crie nem altere arquivo antes da minha aprovação.** Responda em português do Brasil.

## Leia antes, nesta ordem

1. `AGENTS.md`: estrutura, invariantes e checklist.
2. `.agents/workflows/define-screen-contract.md`: é o processo desta tarefa. Siga os passos dele; este prompt só acrescenta o que é específico.
3. `.agents/screens/agreements-planner.md`: é a entrada. A seção "Decisões" diz o que já está resolvido: não reabra. A seção "Em aberto" diz o que vale enquanto não há resposta. O protótipo é só apoio; se divergir do documento, vale o documento.
4. Em `.agents/rules/`, as regras citadas pelo workflow e pelo documento, mais a `DIR-ARQ-013`. O `README.md` da pasta diz em que arquivo está cada ID.

## Confira as pré-condições

Se uma das três primeiras faltar, pare e me diga qual. Não faça o ajuste por conta própria.

1. A branch atual é a `feat/planner`, e a árvore de trabalho está limpa. Se houver algo não commitado, não mexa e me diga o que é.
2. A `DIR-DOM-042`, em `.agents/rules/business/domain.md`, diz que o planner mostra só os ciclos do período escolhido, e a `DIR-DOM-013` diz que ativar e desativar não tem data nem período.
3. `CycleListItemSchema`, em `domain/cycles/models/cycle-list-item.schema.ts`, tem `title`, `subtitle`, `direction` (`"DEBIT"` ou `"CREDIT"`) e `agreement` (`type` e `target`, com id, nome, ícone e cor).
4. `CycleStatusSchema`, em `domain/cycles/models/cycle-primitives.schema.ts`, tem a situação "Dispensado" da `DIR-DOM-037`. Se não tiver, não pare: leve ao checkpoint, com uma proposta de onde e como incluí-la sem mudar o cálculo do banco.

## Escopo

O contrato cobre só a feature `agreements-planner`:

- **Ciclos do período**, com os três grupos, a busca e os filtros.
- **Totais do período**, com o que fica à parte deles.
- **Recorrências na projeção**: todas as não arquivadas, ativadas ou não.
- **Ligar e desligar recorrência**, ação direta e sem período.
- **Simulação**: o que os ciclos escolhidos mudam em cada conta e categoria, com os lançamentos já feitos e os previstos, e a soma das carteiras. É uma leitura à parte, só dos ciclos escolhidos: não acrescente esses dados ao `CycleListItem`.

Fica fora, e só entra no registro do inventário:

- "Ainda vou pagar", "Não houve cobrança" e desfazer a dispensa; criar, editar e cancelar pontual. São as outras duas features do documento, cada uma com o próprio contrato. Aqui, cada ciclo só precisa trazer os dados para a tela saber quais dessas ações oferecer.
- Pagamento e recebimento.
- Aviso de atrasados de antes do período (A8), a não ser que o documento já o registre como decidido.
- Seleção na tabela e na lista de ciclos (A9) e componente de filtros (A11): são de tela, não de contrato.
- Carteira padrão por acordo e simulação por carteira.

## Pontos de partida

São pistas para o passo 2 do workflow. Confira no código antes de adotar:

- Lista de ciclos por período: `features/recurrence-profile/use-cases/get-recurrence-cycles.use-case.ts` e `MacroHorizonInfo`, em `domain/cycles/models/cycle-horizon.schema.ts`. O horizonte de um mês e o deslocamento de um intervalo próprio ainda não existem no cálculo; no contrato interessa só se o formato os comporta.
- Recorrências na projeção: `features/recurrences-overview` e `RecurrenceSummary`. Atenção: o `isActive` dali é calculado e fica falso também na recorrência que ainda não começou ou já terminou.
- Lançamentos da simulação: `MovementListItem`, em `domain/movements/models/movement-list-item.schema.ts`, descreve um lançamento já feito, na perspectiva de uma conta. Avalie se serve de referência; o previsto não tem lançamento nem id.
- Soma das carteiras: `WalletSummary` e `listActiveWallets`, em `domain/wallets`.
- Ativar e desativar: `features/set-recurrence-active`.
- Filtros vindos da URL: `features/recurrence-profile/schemas/recurrence-profile-search-params.schema.ts`.

## Cuidados desta tela

- Título e subtítulo chegam prontos do backend, no formato de cada tipo de acordo. O contrato não leva parâmetro nem escopo para a tela montá-los.
- Busca e filtros não mudam os totais.
- O valor esperado de um ciclo "Não registrada" é referência e fica fora dos quatro totais. O `CycleListItem` não tem campo para ele: proponha no checkpoint onde ele entra, sem confundi-lo com o valor do ciclo.
- No planner, `agreement` vem sempre preenchido (só é nulo nos perfis). Um ciclo se identifica por `agreement.type` + `agreement.target.id` + `from`, nunca pelo nome: a recorrência semanal repete o nome no mesmo período.
- A simulação não grava nada, usa o restante do ciclo pago em parte e aceita ciclos de períodos diferentes. A diferença, o total a receber e o total a pagar não dependem de carteira.
- Na simulação da fatura, a conta afetada é o cartão. As compras dela não somam de novo nas categorias.
- Desligar a recorrência usa o que `set-recurrence-active` já faz, no app todo, enquanto a A10 não for respondida. Repita isso nas dúvidas do checkpoint.
- O pontual aparece na lista, mas não tem página para abrir.
- Não crie `domain/` para o pontual: ele fica em `agreements`.

## Fase 1: checkpoint

Apresente, de forma curta, o inventário (o que reusa e o que falta) e as quatro partes do passo 4 do workflow: **Copiado de**, **Diferente**, **Casos de borda** e **Dúvidas**. Mostre também os tipos propostos, para eu aprovar o formato.

Nos casos de borda, inclua os da tabela do documento e estes:

- A situação "Transferido" existe na `DIR-DOM-037`, mas a entrada não diz em qual dos três grupos ela fica nem se soma nos totais.
- Período sem nenhum ciclo, e busca ou filtro sem resultado.
- Simulação sem nenhum ciclo escolhido, e ciclo escolhido que mudou ou sumiu entre a lista e a leitura.
- Ciclo com valor zero e nome no limite de 100 caracteres.

Termine pedindo a minha aprovação e pare.

## Fase 2: execução, só depois da aprovação

1. Trabalhe na própria `feat/planner`, sem criar outra branch. Não faça push, não abra pull request e não junte a branch a outra.
2. Siga o passo 5 do workflow. O mock cobre todos os tipos de acordo e todas as situações que a tela mostra, além dos casos de borda aprovados.
3. Rode a validação do passo 6. Se algo falhar, corrija; se a falha já existia antes, mostre a saída e diga isso.
4. Faça o commit na `feat/planner`.

**Não faça:** componente, rota, tela, consulta ao banco, cálculo no backend, gravação, migração ou mudança em `prisma/`.

## Entrega

Está pronto quando os critérios de "Pronta quando" do workflow forem atendidos. No fim, diga:

- quais arquivos criou e o que cada função da `factory.ts` devolve;
- o resultado de cada comando da validação;
- o que ficou de fora e o que a próxima etapa precisa saber.
