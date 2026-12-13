# Refatoração: lista de ciclos canônica (feita em 11/12)

> Substitui o plano de 10/12, que previa `statusLabel`, `tone` e `subtitle` no contrato. Ele foi refeito no padrão do extrato de `movements`: contrato semântico, projeção por contexto no backend, componente sem `scope`.
> Commits: `49b3207` (lista canônica) e `4039fac` (playground).

## O que existe agora

| Peça | Onde |
| --- | --- |
| Contrato `CycleListItem` | `cycles/models/cycle-list-item.schema.ts`: `from`, `to`, `dueDate`, `title`, `status`, `amount`, `paid \| null`, `transferred \| null`, `remaining`, `links[]` |
| Fetcher comum (SQL de agregação) | `cycles/infra/repositories/cycle-aggregation-prisma.fetcher.ts`, sem porta. Fica em `repositories/` por causa do SQL cru (`DIR-ARQ-011`) |
| Projeção da recorrência | porta `recurrences/application/interfaces/recurrence-cycle-list-queries.interface.ts`, `RecurrenceCycleListPrismaQueries`, `RecurrenceCycleItemMapper` (+ spec) |
| Use case da recorrência | decide horizonte, regras e janelas; não mapeia mais; erro genérico |
| Vocabulário da situação | `cycles/ui/themes/cycle-status.ts` (`CYCLE_STATUS_THEME`): um mapa fixo por situação, usado por lista, tabela, navegador, resumo e seletor de fatura |
| Componentes | `cycles/ui/components/cycle-list` (mobile), `cycle-table` (desktop) e `cycle-item-drawer` (gaveta com resumo); ações e seleção vêm de quem usa |
| Fachada | `cycles/ui/index.ts` |
| Playground | `/playground/cycles`, dados no próprio arquivo |

## Decisões tomadas

1. Textos da situação: Projetada, Aberta, Pendente, Parcial, Atrasada, Paga, Transferida; Quitada e Não registrada só porque a agregação pode devolvê-las.
2. ~~Mobile e desktop mostram o mesmo~~ (revista em 11/12, `DIR-UX-011`): a linha mobile fica enxuta, com só o valor principal; o toque abre a `CycleItemActionsDrawer`, cujo cabeçalho é o resumo completo (período, vencimento, situação, ciclo relacionado, valor, pago, transferido, restante). A tabela desktop segue com tudo na linha.
3. ~~Navegador de horizonte~~ (foi para `cycles/ui` em 12/12: `HorizonNavigatorDesktop`/`Mobile`, com período e filtro opcionais) e filtro de situação ficam em `recurrences`; o horizonte segue em `RecurrenceCyclesResult`.
4. `DIR-ARQ-013`: o consumidor importa de `cycles` o contrato e a mecânica (motor e fetcher); a projeção é dele.
5. A lista não carrega ações; quem usa passa `onSelectItem` / `rowActions`.
6. Rótulo do valor não entra no contrato: a tabela não mostra cabeçalho, e vocabulário de tela vem por prop (mesmo critério do `summaryLabels` da fatura).
7. Textos de quitação por prop (12/12): `settlementLabels` (`PAYMENT_LABELS` padrão, `RECEIPT_LABELS` para conta a receber). Não é campo do item: a lista mostra ciclos de um contrato só, todos com a mesma direção. Lista que mistura contratos (seletor de liquidação, planner) é outro contrato e outra linha, com a conta em destaque.
8. Estados iguais aos do extrato (12/12): `isLoading` com esqueleto (lista e tabela) e véu ao atualizar a tabela; o erro ocupa o lugar da lista, em quem usa.
9. Tabela (12/12): ícone da situação + título em destaque, vigência como apoio, vínculo clicável (`AccountLinksInline`, de `movements/ui`), situação + vencimento, valores.
10. Ações só entram quando funcionam (12/12): "Ver lançamentos" e "Liquidar" saíram da recorrência até existirem o perfil do ciclo e o registro de pagamento.

## Pendente

- `statusOptions` no contrato se o filtro de situação virar canônico (o parcelamento não usa).
- Extrato: cabeçalho da gaveta do lançamento ainda não é resumo completo (backlog `DIR-FE-022`).
- `aggregateCycles` sai de `ICycleQueries` quando a fatura migrar para o perfil canônico (`pilot/cycle-profile.contrato.md`).
- Parcelamento como segundo consumidor: mapper próprio só para título e vínculos. A situação já vem resolvida da agregação: ciclo transferido acompanha o destino (`DIR-DOM-037`, 12/12).
