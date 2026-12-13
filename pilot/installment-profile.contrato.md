# Contrato do perfil do parcelamento: análise e decisões

> **Fechado em 12/12.** O que vale está nesta seção; o resto do arquivo é a análise de 10/12, mantida como histórico.
>
> - **Contrato:** `GetInstallmentCyclesInput` (`offset`) → `InstallmentCyclesResult { horizon, cycles }`, em `modules/installments/models/schemas/installment-cycles.schema.ts`. Copiado dos ciclos da recorrência; `MacroHorizonInfo` foi para `cycles/models`.
> - **Mock:** `InstallmentFactory.makeGetInstallmentCyclesUseCase`, gerado a partir do parcelamento real.
> - **Decidido:** no cartão, `dueDate` é o vencimento da fatura; navegação por ano, parando no primeiro e no último ano com parcelas.
> - **Substituído:** `{ year, years, cycles }` e o caso B6.
> - **Fora desta iteração:** arquivar (B1–B3), o parcelamento arquivado (B7–B9) e os cenários de seed.
> - **Para o `connect-backend`:** o cálculo de ciclos devolve a data da parcela no cartão, não a da fatura; depois de trocar de cartão, um parcelamento pode ter parcelas em dois cartões, e o mock usa só o atual; o mock supõe fechamento 7 dias antes do vencimento.

> Estado em 10/12. A etapa parou no checkpoint de decisão: a lista de parcelas espera a canonização da lista de ciclos (`pilot/cycle-list.refactor.md`). Atritos em `pilot/installment-profile.atritos.md`.

## Diretriz vigente

Reusa o método **real** quando o backend já está consolidado; mock só para o que falta (atritos 13 e 15). Os estados técnicos (carregando, erro na seção) não são do contrato (atrito 18). Os estados de dado que dependem do real vêm da seed (atrito 16).

## Dados

| Superfície | Dado | Fonte | Situação |
| --- | --- | --- | --- |
| Cabeçalho | nome, categoria, tipo, cartão, arquivado | `InstallmentFactory.makeGetInstallmentByIdUseCase` → `InstallmentListItem` | reuso |
| Card | saldo devedor, "X de N pagas", próximo vencimento, término, situação | `getRemainingAmount`, `paidInstallments`/`totalInstallments`, `nextDueDate`, `endsAt`, `getInstallmentStatus` | reuso ("paga" no cartão = fatura com saldo ≤ 0, já no SQL da view) |
| Confirmação de arquivar | parcelas mantidas e canceladas | `planInstallmentArchive` | reuso |
| Lista de parcelas | parcelas do ano + anos disponíveis | `makeGetInstallmentCyclesUseCase` → `InstallmentCyclesResult { year, years, cycles: CycleListItem[] }` | **novo, mock**, esperando o `CycleListItem` |

Mock da lista: gera as parcelas a partir do `InstallmentListItem` real (data da compra, N, pagas, valor, tipo, atraso), para bater com o cabeçalho. Dados em `infra/mock/`, importados só pela factory. Spec da função geradora cobrindo cada situação.

## Ações

| Ação | Fonte | Situação |
| --- | --- | --- |
| Editar nome | `makeUpdateInstallmentNameUseCase` | reuso |
| Trocar categoria | `makeChangeInstallmentCategoryUseCase` | reuso |
| Ajustar valores e parcelas | `makeAdjustInstallmentValuesUseCase` | reuso |
| Ajustar vencimento (só mês a mês) | `makeAdjustInstallmentDeadlinesUseCase` | reuso |
| Trocar cartão (só em fatura) | `makeChangeInstallmentCardUseCase` | reuso |
| Arquivar | `makeArchiveInstallmentUseCase` → `InstallmentArchiveResult { id, keptCount, cancelledCount, endsAt }` | **novo, mock** (hoje o mock está dentro da action) |

## Casos de borda

| # | Caso | Proposta | Status |
| --- | --- | --- | --- |
| B1 | Arquivar um já arquivado | `failure("Este parcelamento já está arquivado.")` | proposto, falta aprovar |
| B2 | Arquivar com 0 consolidadas | sucesso, `keptCount: 0`, `endsAt: null` | proposto, falta aprovar |
| B3 | ID inexistente ou de outro contexto | `failure("Parcelamento não encontrado.")` | proposto, falta aprovar |
| B4 | Parcela de cartão com fatura quitada (`DIR-DOM-022` × `037`) | situação `PAID` | resolvido em 12/12 pela regra geral da `DIR-DOM-037`, no cálculo comum de ciclos |
| B5 | Pago × transferido no cartão | sem valor secundário; a situação ("Transferida"/"Paga") carrega a distinção | decidido no brief da lista |
| B6 | Ano que abre por padrão | o do próximo vencimento; se quitado, o da última parcela | `voltar`, provisório |
| B7/B9 | Ano sem parcelas; arquivado sem mantidas | `cycles: []`, estado vazio da seção | `voltar`, provisório |
| B8 | Parcelas canceladas ao arquivar | somem da lista | `voltar`, provisório |

## Seed (decidido)

Criar um módulo em `prisma/seed/modules/` (registrado em `registry.ts`, com `dependsOn` do que ler pelo `SeedContext`) com: um parcelamento quitado, um atrasado, um arquivado com parcelas mantidas e um arquivado sem nenhuma mantida.

## Para retomar

1. Canonização da lista de ciclos concluída (`CycleListItem` existe em `@/modules/cycles/models`).
2. Aprovar B1–B3.
3. Executar: seed, `models/` (`InstallmentCyclesQuerySchema`, `InstallmentCyclesResult`, `InstallmentArchiveResult`), factory (2 métodos mock), mock em `infra/mock/` com spec.
4. Validar: `npm run typecheck`, `npm run check:rules`, `npx eslint <arquivos>`, specs do módulo.
