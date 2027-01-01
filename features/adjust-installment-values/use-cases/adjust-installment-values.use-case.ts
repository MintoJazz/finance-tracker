import { buildAgreementAmountAdjustmentDeltas } from "@/domain/agreements/core/amount-tail-deltas";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import { planInstallmentValuesApplication } from "@/domain/installments/core/installment-values-apply";
import type {
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    InstallmentCardRecord,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import type { AdjustInstallmentValuesInput, AdjustInstallmentValuesResult } from "../schemas/adjust-installment-values.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type AdjustInstallmentValuesTx = {
    /** Põe o ajuste em fila com o pagamento, que lança a parcela. */
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelStatusRecord[]>;
    findCardById: (contextId: number, cardId: number) => Promise<InstallmentCardRecord | null>;
    adjustValues: (data: AdjustInstallmentValuesRepositoryDTO) => Promise<AdjustInstallmentValuesRepositoryResult>;
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    updateEndsAt: (agreementId: number, endsAt: string) => Promise<void>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
};

export type AdjustInstallmentValuesDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<AdjustInstallmentValuesTx>;
};

export function makeAdjustInstallmentValues({ findSpaceAccess, runInTransaction }: AdjustInstallmentValuesDeps) {
    return (session: Session, { id, ...data }: AdjustInstallmentValuesInput): Promise<Result<AdjustInstallmentValuesResult>> =>
        runWithSpaceAccess(session, { useCase: "AdjustInstallmentValues", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    await tx.lockBalance(contextId, id);
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    const parcels = await tx.listParcelsStatus(id, contextId);

                    const application = planInstallmentValuesApplication({
                        parcels,
                        name: existing.name,
                        subcategoryId: existing.parentId,
                        newTotalInstallments: data.totalInstallments,
                        editMode: data.editMode,
                        targetAmount: data.editMode === "INSTALLMENT_AMOUNT" ? data.installmentAmount : data.totalAmount,
                    });
                    const { plan, activeCardId, newEndsAt } = application;

                    if (application.willWriteCardTransfers) {
                        if (activeCardId == null) {
                            throw new InstallmentDomainError("Cartão do parcelamento não encontrado.", "CARD_NOT_FOUND");
                        }
                        InstallmentPolicy.validateCard(await tx.findCardById(contextId, activeCardId));
                    }

                    const persisted = await tx.adjustValues({
                        id,
                        contextId,
                        subcategoryId: existing.parentId,
                        cardId: application.isInvoice ? activeCardId : null,
                        updates: application.updates,
                        cancellations: application.cancellations,
                        additions: application.additions,
                    });

                    // O fim e o livro de valores do contrato são de `agreements`.
                    const contract = await tx.findContract(id, contextId);
                    if (contract) {
                        if (contract.endsAt !== newEndsAt) await tx.updateEndsAt(id, newEndsAt);
                        const deltas = buildAgreementAmountAdjustmentDeltas(contract.amountEntries, application.openTail, "Ajuste de valores e parcelas");
                        for (const { amount, effectiveAt, reason } of deltas) {
                            await tx.addAmountEntry({ agreementId: id, delta: amount, effectiveAt, reason });
                        }
                    }

                    return {
                        id: persisted.id,
                        totalInstallments: data.totalInstallments,
                        totalAmount: plan.newTotalAmount,
                        updatedCount: persisted.updatedCount,
                        addedCount: persisted.addedCount,
                        cancelledCount: persisted.cancelledCount,
                    };
                }),
            );
        });
}
