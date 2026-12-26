# Trilha de `operations`

`operations` não seguiu a pipeline de migração dos outros módulos (`DEC-023`): precisou de um desenho próprio. Esta pasta guarda esse desenho e o que falta dele.

## Premissa

Uma operação é uma **ação universal**. "Pagar" abre a mesma operação de qualquer tela, inclusive de uma tela sem relação com o que vai ser pago, e o que a operação vira depende só das intenções escolhidas dentro dela. Uma operação pode ser **muita coisa**: um lançamento simples, uma compra no cartão com a fatura escolhida, uma conta paga com cobrança para outro espaço, parcelada e rateada entre membros que pagam cada um no próprio cartão, ou combinações que ainda não existem. Ela pode tocar qualquer domínio do sistema.

Nenhum exemplo resume o problema. O desenho é avaliado contra as propriedades de `properties.md`, nunca contra casos.

## Estado

A primeira etapa (o comportamento que já existia) terminou em 26/12/2026: o código está em `domain/operations`, `features/record-operation` e `features/operation-choose-card-invoice`, e `modules/operations` foi apagado. A segunda etapa está em `plan.md`. O congelamento da `DEC-023` acabou; um trabalho que muda o que a operação consome altera a operação junto, e o que ficar para depois vira item em `inbox.md`.

## Arquivos

- **`plan.md`**: fases da trilha, do recolhimento à migração.
- **`architecture.md`**: retrato do módulo antigo, antes do redesenho (histórico).
- **`owners.md`**: o que cada domínio dono já oferece a uma operação (modelo, regra, escrita, tela) e as lacunas, por etapa (`DEC-031`).
- **`design.md`**: o desenho aprovado (`DEC-030`, `DEC-031`), com contratos, caminho de uma operação e o que segue em aberto.
- **`properties.md`**: o critério do desenho (escopo da primeira etapa e propriedades). Substitui `scenarios.md`.
- **`questions.md`**: perguntas de desenho, com a resposta de cada uma.
- **`inbox.md`**: itens recebidos de outros trabalhos porque tocam `operations`.
- **`../refactor/modules/operations.md`**: dívida do módulo antigo, fechada (histórico).

## Como registrar um item na inbox

Use o próximo número livre (`OPS-NNN`) e preencha:

- **Origem:** de onde veio (módulo, tarefa, data).
- **O que é:** a necessidade, em uma ou duas frases.
- **Por que toca `operations`:** qual parte do módulo usa, consome ou seria alterada.
- **Contexto:** arquivos envolvidos, o que já foi pensado ou decidido, dúvidas em aberto.
- **Relação com as perguntas:** quais itens de `questions.md` ele afeta.
- **Status:** aguardando, absorvido pelo desenho (com a `DEC`), resolvido na migração.
