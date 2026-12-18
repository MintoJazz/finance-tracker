# Tracker da migração

Estado de cada módulo por etapa da pipeline (`plan.md`). Marque `x` ao concluir a etapa e atualize o status.

**Fase 0:** itens que bloqueiam o piloto concluídos; restam os paralelos (`phase-0.md`).

| Ordem | Módulo | Status | 1 Seed | 2 Rede | 3 Domain | 4 Aplicação | 5 Transporte | 6 UI | 7 Fechamento | 8 Validação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | [`wallets`](modules/wallets.md) | concluído e fechado (retrospectiva aplicada) | x | x | x | x | x | x | x | x |
| 2 | [`cycles`](modules/cycles.md) | concluído e fechado (retrospectiva escrita) | x | x | x | x | x | x | x | x |
| 3 | [`movements`](modules/movements.md) | concluído (retrospectiva escrita) | x | x | x | x | x | x | x | x |
| 4 | [`cards`](modules/cards.md) | concluído (retrospectiva escrita) | x | x | x | x | x | x | x | x |
| — | [`categories`](modules/categories.md) | não iniciado | | | | | | | | |
| — | [`agreements`](modules/agreements.md) | não iniciado | | | | | | | | |
| — | [`recurrences`](modules/recurrences.md) | não iniciado | | | | | | | | |
| — | [`installments`](modules/installments.md) | não iniciado | | | | | | | | |
| — | [`space`](modules/space.md) | parcial (fase 0) | | | | | | | | |
| — | [`auth`](modules/auth.md) | parcial (fase 0) | | | | | | | | |
| — | [`storage`](modules/storage.md) | não iniciado | | | | | | | | |
| 12 | [`operations`](modules/operations.md) | não iniciado | | | | | | | | |
