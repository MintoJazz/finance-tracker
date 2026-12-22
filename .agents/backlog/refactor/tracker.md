# Tracker da migração

Estado de cada módulo por etapa da pipeline (`plan.md`). Marque `x` ao concluir a etapa e atualize o status.

**Fase 0:** itens que bloqueiam o piloto concluídos; restam os paralelos (`phase-0.md`).

| Ordem | Módulo | Status | 1 Seed | 2 Rede | 3 Domain | 4 Aplicação | 5 Transporte | 6 UI | 7 Fechamento | 8 Validação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | [`wallets`](modules/wallets.md) | concluído e fechado (retrospectiva aplicada) | x | x | x | x | x | x | x | x |
| 2 | [`cycles`](modules/cycles.md) | concluído e fechado (retrospectiva escrita) | x | x | x | x | x | x | x | x |
| 3 | [`movements`](modules/movements.md) | concluído (retrospectiva escrita) | x | x | x | x | x | x | x | x |
| 4 | [`cards`](modules/cards.md) | concluído (retrospectiva escrita) | x | x | x | x | x | x | x | x |
| 5 | [`agreements`](modules/agreements.md) | concluído | x | x | x | x | x | x | x | x |
| — | [regra de baixa](settlement-rule.md) | concluída para parcelamentos; leituras ficam com `installments` (`DEC-024`) | | | | | | | | |
| 6 | [`categories`](modules/categories.md) | concluído; tela desligada, migrado só o que outros módulos usam (`DEC-027`) | x | x | x | x | x | x | x | x |
| 7 | [`recurrences`](modules/recurrences.md) | concluído (telas conferidas à mão em 22/12/2026) | x | x | x | x | x | x | x | x |
| 8 | [`installments`](modules/installments.md) | concluído (telas conferidas à mão em 22/12/2026) | x | x | x | x | x | x | x | x |
| 9 | [`storage`](modules/storage.md) | concluído (telas conferidas à mão em 22/12/2026) | x | x | x | x | x | x | x | x |
| 10 | [`space`](modules/space.md) | concluído (telas conferidas à mão em 22/12/2026) | x | x | x | x | x | x | x | x |
| 11 | [`auth`](modules/auth.md) | concluído (telas conferidas à mão em 22/12/2026) | x | x | x | x | x | x | x | x |
| 12 | [`operations`](modules/operations.md) | fora da pipeline: trilha de redesenho em [`../operations/`](../operations/README.md) (`DEC-023`) | | | | | | | | |

**Migração concluída em 22/12/2026.** Todos os módulos estão em `domain/` e `features/`; só `modules/operations` segue legado, congelado até o redesenho (`DEC-023`). Ajuste de regras e allowlist ao fim da migração: [`closing.md`](closing.md).
