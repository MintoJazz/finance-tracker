import { addMonths } from "date-fns";
import { buildAgreementAmountAdjustmentDeltas } from "@/domain/agreements/core/amount-tail-deltas";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import { planInstallmentValuesReconciliation } from "@/domain/installments/core/installment-values-plan";
import type {
    AdjustInstallmentValuesAddItem,
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    AdjustInstallmentValuesTailPoint,
    AdjustInstallmentValuesUpdateItem,
    InstallmentCardRecord,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import type { AdjustInstallmentValuesInput, AdjustInstallmentValuesResult } from "../schemas/adjust-installment-values.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type AdjustInstallmentValuesTx = {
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
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    const parcels = await tx.listParcelsStatus(
                        id,
                        contextId
                    );

                    const consolidatedParcels = parcels.filter((p) => p.isConsolidated);
                    const openParcels = parcels.filter((p) => !p.isConsolidated);
                    const consolidatedAmount = consolidatedParcels.reduce(
                        (sum, parcel) => sum + parcel.amount,
                        0
                    );
                    const lastExistingRefDate =
                        parcels.length > 0 ? parcels[parcels.length - 1].refDate : null;

                    const targetAmount =
                        data.editMode === "INSTALLMENT_AMOUNT"
                            ? data.installmentAmount
                            : data.totalAmount;

                    const plan = planInstallmentValuesReconciliation({
                        totalInstallments: parcels.length,
                        consolidatedInstallments: consolidatedParcels.length,
                        consolidatedAmount,
                        endsAt: lastExistingRefDate,
                        newTotalInstallments: data.totalInstallments,
                        editMode: data.editMode,
                        targetAmount,
                    });

                    const isInvoice = parcels.some(
                        (parcel) => parcel.transferEntryId !== null || parcel.cardId !== null
                    );

                    let activeCardId: number | null = null;
                    if (isInvoice) {
                        for (let i = openParcels.length - 1; i >= 0; i -= 1) {
                            if (openParcels[i].cardId != null) {
                                activeCardId = openParcels[i].cardId;
                                break;
                            }
                        }
                        if (activeCardId == null) {
                            for (let i = parcels.length - 1; i >= 0; i -= 1) {
                                if (parcels[i].cardId != null) {
                                    activeCardId = parcels[i].cardId;
                                    break;
                                }
                            }
                        }
                    }

                    const keptOpen = openParcels.slice(0, plan.keptOpenCount);
                    const cancelledOpen = openParcels.slice(plan.keptOpenCount);

                    const openAmounts = Array<number>(plan.targetOpenCount).fill(
                        plan.baseOpenAmount
                    );
                    if (plan.targetOpenCount > 0) {
                        openAmounts[plan.targetOpenCount - 1] = plan.lastOpenAmount;
                    }

                    const addedDates: string[] = [];
                    if (plan.addedCount > 0) {
                        if (!lastExistingRefDate) {
                            throw new InstallmentDomainError(
                                "Nenhuma parcela base encontrada para expandir o parcelamento.",
                                "NO_BASE_PARCEL"
                            );
                        }
                        const baseDate = civilToLocalNoon(lastExistingRefDate);
                        for (let i = 1; i <= plan.addedCount; i += 1) {
                            addedDates.push(toCivilString(addMonths(baseDate, i)));
                        }
                    }

                    // Ordenação cronológica final para atribuir numeração (k/N) consistente.
                    type ActiveSlot =
                        | { kind: "consolidated"; refDate: string; order: number }
                        | { kind: "kept"; refDate: string; order: number; keptIdx: number }
                        | { kind: "added"; refDate: string; order: number; addedIdx: number };

                    const slots: ActiveSlot[] = [
                        ...consolidatedParcels.map((p, idx) => ({
                            kind: "consolidated" as const,
                            refDate: p.refDate,
                            order: idx,
                        })),
                        ...keptOpen.map((p, idx) => ({
                            kind: "kept" as const,
                            refDate: p.refDate,
                            order: consolidatedParcels.length + idx,
                            keptIdx: idx,
                        })),
                        ...addedDates.map((refDate, idx) => ({
                            kind: "added" as const,
                            refDate,
                            order: consolidatedParcels.length + keptOpen.length + idx,
                            addedIdx: idx,
                        })),
                    ];

                    slots.sort(
                        (a, b) =>
                            a.refDate.localeCompare(b.refDate) || a.order - b.order
                    );

                    const keptParcelNumber = new Map<number, number>();
                    const addedParcelNumber = new Map<number, number>();
                    slots.forEach((slot, index) => {
                        const num = index + 1;
                        if (slot.kind === "kept") keptParcelNumber.set(slot.keptIdx, num);
                        if (slot.kind === "added") addedParcelNumber.set(slot.addedIdx, num);
                    });

                    const updates: AdjustInstallmentValuesUpdateItem[] = [];
                    for (let i = 0; i < keptOpen.length; i += 1) {
                        const parcel = keptOpen[i];
                        const nextAmount = openAmounts[i];
                        if (parcel.amount !== nextAmount) {
                            const num = keptParcelNumber.get(i) ?? consolidatedParcels.length + i + 1;
                            updates.push({
                                accrualEntryId: parcel.accrualEntryId,
                                transferEntryId: parcel.transferEntryId,
                                newAmount: nextAmount,
                                description: `${existing.name} (${num}/${data.totalInstallments})`,
                            });
                        }
                    }

                    const cancellations = cancelledOpen.map((parcel) => ({
                        accrualEntryId: parcel.accrualEntryId,
                        transferEntryId: parcel.transferEntryId,
                    }));

                    const additions: AdjustInstallmentValuesAddItem[] = [];
                    if (addedDates.length > 0) {
                        if (existing.parentId == null) {
                            throw new InstallmentDomainError(
                                "Subcategoria do parcelamento não encontrada.",
                                "SUBCATEGORY_NOT_FOUND"
                            );
                        }
                        for (let i = 0; i < addedDates.length; i += 1) {
                            const num =
                                addedParcelNumber.get(i) ??
                                consolidatedParcels.length + keptOpen.length + i + 1;
                            additions.push({
                                date: addedDates[i],
                                amount: openAmounts[keptOpen.length + i],
                                description: `${existing.name} (${num}/${data.totalInstallments})`,
                            });
                        }
                    }

                    const willCreateCardTransfers =
                        isInvoice &&
                        (updates.some((u) => u.transferEntryId !== null) ||
                            additions.length > 0);

                    if (willCreateCardTransfers) {
                        if (activeCardId == null) {
                            throw new InstallmentDomainError(
                                "Cartão do parcelamento não encontrado.",
                                "CARD_NOT_FOUND"
                            );
                        }
                        const card = await tx.findCardById(
                            contextId,
                            activeCardId
                        );
                        InstallmentPolicy.validateCard(card);
                    }

                    const newEndsAt = slots[slots.length - 1].refDate;

                    const openTailAmounts: AdjustInstallmentValuesTailPoint[] = [
                        ...keptOpen.map((parcel, idx) => ({
                            date: parcel.refDate,
                            amount: openAmounts[idx],
                        })),
                        ...addedDates.map((date, idx) => ({
                            date,
                            amount: openAmounts[keptOpen.length + idx],
                        })),
                    ];

const persisted = await tx.adjustValues({
                        id,
                        contextId,
                        subcategoryId: existing.parentId,
                        cardId: isInvoice ? activeCardId : null,
                        updates,
                        cancellations,
                        additions,
                    });

                    // O fim e o livro de valores do contrato são de `agreements`.
                    const contract = await tx.findContract(id, contextId);
                    if (contract) {
                        if (contract.endsAt !== newEndsAt) await tx.updateEndsAt(id, newEndsAt);
                        const deltas = buildAgreementAmountAdjustmentDeltas(contract.amountEntries, openTailAmounts, "Ajuste de valores e parcelas");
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
