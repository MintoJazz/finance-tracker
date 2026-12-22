# Ajustes de arquitetura pós-migração

Levantamento de 22/12/2026 (decisões em `DEC-029`). Este arquivo guarda o que a tarefa 3 achou e a proposta de destino. **Aprovado em 22/12/2026 (incluindo a opção 1 do ponto aberto); movimentação feita, ver seção 6.**

## 1. Funções puras em `features/*/use-cases/` que não são use cases

| Arquivo | Linhas | O que faz | Usado por | Dono natural |
| --- | --- | --- | --- | --- |
| `recurrence-profile/use-cases/resolve-cycle-horizon.ts` | 93 | Intervalo e rótulo da lista de ciclos: vigência (contrato a termo), período escolhido ou bloco do calendário (ano; trimestre se semanal; 10 anos se anual) | `get-recurrence-cycles` | `domain/cycles/core` |
| `recurrence-profile/use-cases/to-recurrence-cycle-item.ts` | 23 | `AggregatedCycleRow` → `CycleListItem` (pago pela carteira, sem transferido) | `get-recurrence-cycles` | `domain/recurrences/core` |
| `installment-profile/use-cases/to-installment-cycle.ts` | 55 | Parcela → `CycleListItem` (fatura: tudo vai para o cartão; mês a mês: valor pago e restante) | `get-installment-cycles` | `domain/installments/core` |

Não há outras funções puras soltas em `use-cases/` (o resto dos arquivos é `*.use-case.ts`). Os três têm spec co-localizado, que acompanha o arquivo.

## 2. Horizonte e itens de ciclo, por feature

- **`recurrence-profile`**: o horizonte é calculado na feature (`resolveCycleHorizon`), sobre `CycleHorizonCalculator` (`domain/cycles/core`). O calculador só tem esse consumidor; o modo `ROLLING` não tem uso. A função recebe `Pick<RecurrenceDetails, "frequency" | "startsAt" | "endsAt">`, mas só usa três campos que não são da recorrência: frequência, início e fim do contrato. Tem um `toCivil` local que repete `toCivilString` de `lib/civil-date`.
- **`installment-profile`**: o horizonte já mora no core (`calculateInstallmentCycleHorizon`, em `domain/installments/core/installment-schedule.ts`). É outra regra: blocos de 12 meses ancorados na 1ª parcela, abrindo no bloco da próxima em aberto, com datas em texto. Só a projeção (`toInstallmentCycle`) está na feature.
- **`card-profile`**: não tem lista de ciclos nem horizonte. O ciclo do cartão é um por vez, com anterior e próximo, e tudo isso já está em `domain/cycles/core` (`resolve-cycle-detail`, `to-cycle-detail`). Nada a mover.
- **`domain/cycles/core`**: tem o calculador genérico e o `MacroHorizonInfo` (`models/cycle-horizon.schema.ts`). Falta nele o que a recorrência montou à mão: rótulo, flags de paginação e as regras de vigência e de período escolhido.

O que se repete de fato é o contrato `MacroHorizonInfo` montado em dois lugares (recorrência e parcelamento) com regras de janela diferentes. As regras de janela não são a mesma regra; unificá-las mudaria comportamento.

## 3. Extrato de carteira × extrato de cartão

`list-wallet-statement-entries.use-case.ts` e `list-card-statement-entries.use-case.ts` têm 57 linhas cada e, trocando carteira por cartão, diferem só em três pontos: o comentário, o nome do campo (`walletId`/`cardId`, `findWalletById`/`findCardById`) e a mensagem "não encontrado". (A medida de 74% do levantamento ficou abaixo disso porque conta nomes.)

- **Regra comum:** nenhuma. Não há decisão de negócio nos dois: é "verificar acesso, confirmar que a conta existe no contexto (arquivada também conta, `DIR-ARQ-010`), listar a página do extrato, devolver com as opções de tipo".
- **Cola:** tudo. A regra do extrato (projeção na perspectiva da conta) está em `domain/movements/infra` (`makeWalletStatementQueries`/`makeCardStatementQueries`), que são duas consultas distintas.
- **Conclusão:** é a leitura trivial repetida da decisão 4 (`DEC-029`). Não extrair: um use case comum teria de viver em `domain/` (use case é da feature, `DIR-ARQ-018`) ou ser importado entre features (`DIR-FE-028`), e a mensagem por conta viraria parâmetro.

## 4. Proposta de destino

| O quê | Para onde | Como |
| --- | --- | --- |
| `resolveCycleHorizon` | `domain/cycles/core/resolve-cycle-horizon.ts` | Parâmetro `{ frequency: CycleFrequency; startsAt: string \| null; endsAt: string \| null; filters; today }`, sem tipo de recorrência (`DEC-026`). Trocar o `toCivil` local por `toCivilString`. A recorrência passa os campos. O spec vai junto, sem mudar asserções. |
| `toRecurrenceCycleItem` | `domain/recurrences/core/recurrence-cycle-item.ts` | Precisa de `AggregatedCycleRow`, que hoje está em `domain/cycles/core/cycle.types.ts`; um domínio não importa o `core` de outro (`DIR-ARQ-018`). **Ponto aberto abaixo.** |
| `toInstallmentCycle` e o tipo `InstallmentParcel` | `domain/installments/core/installment-cycle-item.ts` | Só usa tipos de `models/` (`CycleListItem` de `cycles/models`, `import type`) e `lib`. Sem conflito. O spec vai junto. |
| Calculadores de horizonte | ficam onde estão | `calculateInstallmentCycleHorizon` (parcelas) e `CycleHorizonCalculator` (frequência) respondem a perguntas diferentes. |
| Extratos | ficam nas features | Ver seção 3. |
| `ROLLING` do `CycleHorizonCalculator` | fica | Sem uso, mas está coberto por spec; remover é decisão à parte. |

### Ponto aberto: onde mora `AggregatedCycleRow`

A proposta do pedido ("projeção para item de cada dono em `domain/<dono>/core`") esbarra em `DIR-ARQ-018` só para a recorrência. Opções:

1. **(recomendada)** Mover o tipo `AggregatedCycleRow` (e só ele) de `cycles/core/cycle.types.ts` para `domain/cycles/models/`, onde `import type` entre domínios é permitido. Não muda comportamento nem contrato.
2. Deixar `toRecurrenceCycleItem` na feature, como projeção de exibição exclusiva da tela (exceção prevista para `backend/core.md`). Custo: continua o único mapeamento de ciclo fora de um domínio.
3. Declarar `cycles` domínio base. Descartada: `cycles` lê `agreements` e o razão (`DEC-019`), e a lista de base ficaria sem critério.

## 5. O que fica na feature

`get-recurrence-cycles` e `get-installment-cycles` (acesso, busca, chamada ao `core`, filtro e montagem do resultado); o mapa de filtros de situação da recorrência (`STATUS_FILTERS`), que traduz o filtro da tela; os dois extratos.

## 6. Resultado

Movido sem mudar comportamento; os specs foram junto e as asserções ficaram iguais (645 testes do Vitest e 233 do `tsx` antes e depois):

- `resolveCycleHorizon` → `domain/cycles/core/resolve-cycle-horizon.ts`. O parâmetro `recurrence` virou `agreement` (`{ frequency, startsAt?, endsAt? }`), só mudança de nome nas chamadas do spec; o `toCivil` local foi trocado por `toCivilString`.
- `toRecurrenceCycleItem` → `domain/recurrences/core/recurrence-cycle-item.ts`.
- `toInstallmentCycle` e `InstallmentParcel` → `domain/installments/core/installment-cycle-item.ts`.
- `AggregatedCycleRow` virou o schema `AggregatedCycleRowSchema` em `domain/cycles/models/aggregated-cycle-row.schema.ts` (`models/` só tem Zod, `DIR-CORE-001`); `cycles/core/cycle.types.ts` o reexporta e os demais imports não mudaram.
