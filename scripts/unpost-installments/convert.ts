import type { AgreementAccount } from "@/domain/agreements/models/agreement-account.schema";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { DomainError } from "@/lib/domain-error";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { planParcels, type ParcelPlan } from "./plan";

/** Tudo o que a pessoa vê de uma parcela; o identificador do lançamento é o que muda. */
const visible = (parcels: readonly InstallmentParcelRecord[]) =>
    JSON.stringify(parcels.map(({ refDate, amount, dueDate, windowFrom, windowTo, settledAmount, isPaid, isConsolidated }) => [refDate, amount, dueDate, windowFrom, windowTo, settledAmount, isPaid, isConsolidated]));

/**
 * Estorna os lançamentos das parcelas em aberto de um parcelamento sem cartão, com a conta travada. Relê as parcelas
 * no fim: se alguma mudou de valor, data ou situação, recusa, e a transação de quem chama é desfeita.
 */
export async function unpostInstallment(tx: Prisma.TransactionClient, contextId: number, { id, contract }: AgreementAccount): Promise<ParcelPlan[]> {
    const { lockBalance, listLiveEntries, createReversal } = bindMovementRepository(tx);
    const { listParcelsStatus } = bindInstallmentRepository(tx);
    await lockBalance(contextId, id);

    const before = await listParcelsStatus(id, contextId);
    if (before.some(({ cardId }) => cardId !== null)) return [];

    const plan = planParcels(before, await listLiveEntries(id, contextId, null), contract.startsAt);
    for (const { decision } of plan) {
        if (decision.kind === "REVERSE") await createReversal(contextId, decision.entryId);
    }
    if (visible(await listParcelsStatus(id, contextId)) !== visible(before)) {
        throw new DomainError("o estorno mudaria o valor, a data ou a situação de alguma parcela");
    }
    return plan;
}
