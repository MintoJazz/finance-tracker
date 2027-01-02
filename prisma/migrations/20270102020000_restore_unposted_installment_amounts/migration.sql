-- A migração 20270101210000 entendia um mês sem lançamento como parcela cancelada e zerava o valor dele. Um parcelamento
-- criado já com o código novo, mas antes dela, nasce sem lançamento nenhum e por isso ficou com todas as parcelas zeradas.
-- A parcela cancelada de verdade tem um lançamento estornado no mês. Onde nunca houve nenhum, sai o par de ajustes que
-- aquela migração gravou (-valor no mês da parcela, +valor no seguinte), e o contrato volta ao que era.
DELETE FROM "AgreementAmountEntry" ae
USING "Balance" b
WHERE b.id = ae."agreementId"
  AND b."balanceType" = 'INSTALLMENT'
  AND ae.reason = 'Parcela cancelada'
  AND NOT EXISTS (
    SELECT 1 FROM "Movement" m
    JOIN "Entry" e ON e.id = m."entryId" AND e.type = 'ACCRUAL'
    WHERE m."balanceId" = b.id
      AND date_trunc('month', COALESCE(e."competanceDate", e."dueDate"))
          = date_trunc('month', ae."effectiveAt") - CASE WHEN ae.amount > 0 THEN INTERVAL '1 month' ELSE INTERVAL '0' END);
