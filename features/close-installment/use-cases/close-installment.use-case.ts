import { buildAgreementAmountAdjustmentDeltas } from "@/domain/agreements/core/amount-tail-deltas";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { planInstallmentClose } from "@/domain/installments/core/installment-close-plan";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { InstallmentClosePreview } from "@/domain/installments/models/installment-close.schema";
import type {
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    InstallmentCardRecord,
    InstallmentParcelRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CloseInstallmentInput } from "../schemas/close-installment.schema";

export type CloseInstallmentTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelRecord[]>;
    findCardById: (contextId: number, cardId: number) => Promise<InstallmentCardRecord | null>;
    adjustValues: (data: AdjustInstallmentValuesRepositoryDTO) => Promise<AdjustInstallmentValuesRepositoryResult>;
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    updateEndsAt: (agreementId: number, endsAt: string) => Promise<void>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
    archiveAccount: (balanceId: number, contextId: number) => Promise<void>;
};

export type CloseInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<CloseInstallmentTx>;
    now?: () => Date;
};

/** Encerra antes do fim (`DIR-DOM-041`): cancela o que falta, sem apagar nada. Se nenhuma parcela fica, a conta é arquivada. */
export function makeCloseInstallment({ findSpaceAccess, runInTransaction, now = () => new Date() }: CloseInstallmentDeps) {
    return (session: Session, { id }: CloseInstallmentInput): Promise<Result<InstallmentClosePreview>> =>
        runWithSpaceAccess(session, { useCase: "CloseInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    // Um pagamento ao mesmo tempo espera a vez e encontra a parcela já cancelada.
                    await tx.lockBalance(contextId, id);
                    const installment = await tx.findByIdAndContextId(id, contextId);
                    if (!installment) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(installment.isArchived);

                    const plan = planInstallmentClose({
                        parcels: await tx.listParcelsStatus(id, contextId),
                        name: installment.name,
                        today: toCivilString(now()),
                    });
                    for (const cardId of plan.cardIds) InstallmentPolicy.assertCardAcceptsReversal(await tx.findCardById(contextId, cardId));

                    await tx.adjustValues({
                        id,
                        contextId,
                        subcategoryId: installment.parentId,
                        cardId: null,
                        updates: plan.updates,
                        cancellations: plan.cancellations,
                        additions: [],
                    });

                    const contract = await tx.findContract(id, contextId);
                    if (contract) {
                        if (plan.newEndsAt && contract.endsAt !== plan.newEndsAt) await tx.updateEndsAt(id, plan.newEndsAt);
                        const deltas = buildAgreementAmountAdjustmentDeltas(contract.amountEntries, plan.contractTail, "Parcelamento encerrado");
                        for (const { amount, effectiveAt, reason } of deltas) {
                            await tx.addAmountEntry({ agreementId: id, delta: amount, effectiveAt, reason });
                        }
                    }

                    // Por último: conta arquivada não recebe estorno.
                    if (plan.preview.keptCount === 0) await tx.archiveAccount(id, contextId);
                    return plan.preview;
                }),
            );
        });
}
