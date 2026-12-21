-- Regra de baixa (DEC-024, DIR-DB-050): destino declarado da baixa de uma obrigação.

-- CreateEnum
CREATE TYPE "SettlementMode" AS ENUM ('AUTO', 'MANUAL');

-- CreateTable
CREATE TABLE "SettlementRule" (
    "id" SERIAL NOT NULL,
    "agreementId" INTEGER NOT NULL,
    "destinationBalanceId" INTEGER NOT NULL,
    "mode" "SettlementMode" NOT NULL,
    "effectiveFrom" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettlementRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SettlementRule_destinationBalanceId_idx" ON "SettlementRule"("destinationBalanceId");

-- CreateIndex
CREATE UNIQUE INDEX "SettlementRule_agreementId_effectiveFrom_key" ON "SettlementRule"("agreementId", "effectiveFrom");

-- AddForeignKey
ALTER TABLE "SettlementRule" ADD CONSTRAINT "SettlementRule_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "Agreement"("balanceId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementRule" ADD CONSTRAINT "SettlementRule_destinationBalanceId_fkey" FOREIGN KEY ("destinationBalanceId") REFERENCES "Balance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preenchimento: parcelamentos em fatura já gravados. Uma versão a cada mudança de cartão entre os
-- TRANSFER vivos, em ordem de competência.
WITH live_transfer AS (
  SELECT DISTINCT ON (i.id, COALESCE(e."competanceDate", e."dueDate")::date)
         i.id AS "agreementId",
         cb.id AS "cardId",
         COALESCE(e."competanceDate", e."dueDate")::date AS ref
  FROM "Balance" i
  JOIN "Agreement" a ON a."balanceId" = i.id
  JOIN "Movement" m  ON m."balanceId" = i.id
  JOIN "Entry" e     ON e.id = m."entryId" AND e.type = 'TRANSFER'
  JOIN "Movement" cm ON cm."entryId" = e.id
  JOIN "Balance" cb  ON cb.id = cm."balanceId" AND cb."balanceType" = 'CREDIT' AND cb."contextId" = i."contextId"
  WHERE i."balanceType" = 'INSTALLMENT'
    AND e."reversesEntryId" IS NULL
    AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id)
  ORDER BY i.id, COALESCE(e."competanceDate", e."dueDate")::date, e.id DESC
),
marked AS (
  SELECT t.*, LAG(t."cardId") OVER (PARTITION BY t."agreementId" ORDER BY t.ref) AS "previousCardId"
  FROM live_transfer t
)
INSERT INTO "SettlementRule" ("agreementId", "destinationBalanceId", "mode", "effectiveFrom")
SELECT "agreementId", "cardId", 'AUTO', ref
FROM marked
WHERE "previousCardId" IS DISTINCT FROM "cardId";
