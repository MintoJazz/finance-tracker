import type { NewSettlementRuleVersion, SettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { ChangeInstallmentCardRepositoryDTO, ChangeInstallmentCardRepositoryResult, InstallmentCardRecord, InstallmentParcelStatusRecord, InstallmentRecord } from "@/domain/installments/models/installment-records";
import type { ChangeInstallmentCardInput, ChangeInstallmentCardResult } from "../schemas/change-installment-card.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type ChangeInstallmentCardTx = {
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    findCardById: (contextId: number, cardId: number) => Promise<InstallmentCardRecord | null>;
    findSettlementRule: (agreementId: number, contextId: number) => Promise<SettlementRuleVersion | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelStatusRecord[]>;
    changeCard: (data: ChangeInstallmentCardRepositoryDTO) => Promise<ChangeInstallmentCardRepositoryResult>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
};

export type ChangeInstallmentCardDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<ChangeInstallmentCardTx>;
};

export function makeChangeInstallmentCard({ findSpaceAccess, runInTransaction }: ChangeInstallmentCardDeps) {
    return (session: Session, { id, cardId }: ChangeInstallmentCardInput): Promise<Result<ChangeInstallmentCardResult>> =>
        runWithSpaceAccess(session, { useCase: "ChangeInstallmentCard", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    InstallmentPolicy.validateCard(await tx.findCardById(contextId, cardId));

                    // Em fatura é o parcelamento cuja regra de baixa aponta para um cartão (DIR-DB-050).
                    const rule = await tx.findSettlementRule(id, contextId);
                    InstallmentPolicy.assertCanChangeCard(rule?.destinationType === "CREDIT" ? "INVOICE" : "MONTHLY");

                    const parcels = await tx.listParcelsStatus(id, contextId);
                    const openParcels = parcels.filter((parcel) => !parcel.isConsolidated);
                    InstallmentPolicy.assertHasOpenParcels(parcels.length - openParcels.length, parcels.length);

                    const transferEntryIds = openParcels
                        .map((parcel) => parcel.transferEntryId)
                        .filter((entryId): entryId is number => entryId !== null);
                    if (transferEntryIds.length === 0) {
                        throw new InstallmentDomainError("Nenhuma parcela em aberto vinculada a cartão encontrada.", "NO_OPEN_CARD_PARCELS");
                    }

                    const changed = await tx.changeCard({ id, contextId, cardId, transferEntryIds });

                    // Nova versão da regra a partir da 1ª parcela em aberto.
                    if (changed.updatedEntriesCount > 0) {
                        await tx.saveSettlementRule({ agreementId: id, destinationBalanceId: cardId, mode: "AUTO", effectiveFrom: openParcels[0].refDate });
                    }

                    return changed;
                }),
            );
        });
}
