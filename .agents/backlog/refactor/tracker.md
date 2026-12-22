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
| 7 | [`recurrences`](modules/recurrences.md) | em validação (falta conferir as telas no navegador) | x | x | x | x | x | x | x | |
| 8 | [`installments`](modules/installments.md) | em validação (telas por conferir à mão) | x | x | x | x | x | x | x | |
| 9 | [`storage`](modules/storage.md) | em validação (avatar do cadastro por conferir à mão, precisa do MinIO) | x | x | x | x | x | x | x | |
| 10 | [`space`](modules/space.md) | em validação (troca de espaço na sidebar por conferir à mão) | x | x | x | x | x | x | x | |
| 11 | [`auth`](modules/auth.md) | em validação (login, cadastro com avatar e sidebar por conferir à mão) | x | x | x | x | x | x | x | |
| 12 | [`operations`](modules/operations.md) | fora da pipeline: trilha de redesenho em [`../operations/`](../operations/README.md) (`DEC-023`) | | | | | | | | |
