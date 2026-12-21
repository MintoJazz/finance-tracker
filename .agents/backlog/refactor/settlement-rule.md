# Tarefa: regra de baixa (`DEC-024`)

- **Status:** concluída para parcelamentos (18/12/2026)
- **Ordem:** depois de `agreements` e antes de `categories`
- **Depende de:** `agreements` (concluído)
- **Por que fora da pipeline:** muda schema e modelagem; não é migração de módulo.

## Trabalho

O caso entre contextos (repasse, reembolso) fica fora desta tarefa: ver [`settlement-rule-cross-context.md`](settlement-rule-cross-context.md).

Direção decidida em 18/12/2026: tabela satélite de `Agreement`, destino `Balance`, modo `AUTO`/`MANUAL`, versão imutável por `effectiveFrom`. A regra é intenção; o razão é o fato. É tarefa própria (ponto d da `DEC-024`), logo depois da migração de `agreements`. Os pontos abertos precisam de decisão antes da etapa 3 desta tarefa.

- [x] **Decidir os pontos abertos da `DEC-024`:** c e e decididos; b adiado para a baixa de ciclos; a e f são de `recurrences`.
- [x] **Etapa 1 (seed).** Parcelamento em fatura, parcelamento com troca de cartão (duas versões) e recorrência com cartão padrão. Os repasses `MANUAL` e `AUTO` ficam com o ponto b.
- [x] **Etapa 2 (rede de segurança).** Caracterizar o vínculo atual: criação com N `TRANSFER`, troca de cartão com estorno e novo `TRANSFER` só nas parcelas em aberto (`installment-prisma.repository.ts`, `changeCard`), tipo deduzido da presença de `TRANSFER` (`ChangeInstallmentCardUseCase`), `cardBalanceId` deduzido em `vw_installment_summary`, e a baixa de repasse. Restante e situação não podem mudar (`DIR-DB-045`, `DIR-DB-046`).
- [x] **Etapa 3 (domain).** Schema e migração Prisma da tabela; modelo e repositório em `domain/agreements`, com a escrita utilizável dentro de uma transação aberta por outro (`bind*Repository(tx)`), porque `installments` e `operations` gravam a regra junto com lançamentos.
- [x] **Migração de dados.** Uma regra por parcelamento em fatura existente, a partir dos `TRANSFER` vigentes, conforme o ponto c.
- [x] **Checagens.** `check:db`: todo `TRANSFER` antecipado em aberto aponta para o destino vigente da regra (`DIR-DB-050`). Schema: unicidade de `agreementId` + `effectiveFrom`.
- [ ] **Coordenar com:** `installments` (ler cartão e tipo pela regra; a escrita atômica já está feita), `recurrences` (cartão padrão), `cycles` (só se o ponto a for "sim") e `operations` (`OPS-006`, congelado por `DEC-023`).
- [x] **Fechamento.** `DIR-DB-022` e `DIR-DB-050` atualizadas e `DIR-DB-050` ativa; `DIR-DB-051` segue pendente. `-021`, `-027`, `-044` e `-046` não mudam enquanto as leituras forem as mesmas.
