import { buildAgreementAmountAdjustmentDeltas } from "@/domain/agreements/core/amount-tail-deltas";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type {
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    InstallmentCardRecord,
    InstallmentInvoiceWindow,
    InstallmentParcelRecord,
    InstallmentRecord,
} from "@/domain/installments/models/installment-records";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { DiscardInstallmentInput } from "../schemas/discard-installment.schema";

export type DiscardInstallmentTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelRecord[]>;
    findCardById: (contextId: number, cardId: number) => Promise<InstallmentCardRecord | null>;
    hasInvoicePayment: (contextId: number, windows: InstallmentInvoiceWindow[]) => Promise<boolean>;
    adjustValues: (data: AdjustInstallmentValuesRepositoryDTO) => Promise<AdjustInstallmentValuesRepositoryResult>;
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    addAmountEntry: (entry: { agreementId: number; delta: number; effectiveAt: Date; reason: string }) => Promise<void>;
    archiveAccount: (balanceId: number, contextId: number) => Promise<void>;
};

export type DiscardInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<DiscardInstallmentTx>;
};

/**
 * Desfaz o cadastro errado de um parcelamento no cartão (`DIR-DOM-041`): estorna todas as parcelas, também as de
 * fatura fechada, e a conta sai da lista. Recusa quando alguma fatura dele já recebeu pagamento.
 */
export function makeDiscardInstallment({ findSpaceAccess, runInTransaction }: DiscardInstallmentDeps) {
    return (session: Session, { id }: DiscardInstallmentInput): Promise<Result<void>> =>
        runWithSpaceAccess(session, { useCase: "DiscardInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            await runInTransaction(async (tx) => {
                await tx.lockBalance(contextId, id);
                const installment = await tx.findByIdAndContextId(id, contextId);
                if (!installment) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                InstallmentPolicy.assertNotArchived(installment.isArchived);

                const parcels = await tx.listParcelsStatus(id, contextId);
                const windows = parcels.flatMap(({ cardId, windowFrom, windowTo }) => (cardId === null ? [] : [{ cardId, from: windowFrom, to: windowTo }]));
                InstallmentPolicy.assertIsInvoice(windows.length, parcels.length);

                // Um pagamento de fatura ao mesmo tempo espera a vez.
                const cardIds = [...new Set(windows.map(({ cardId }) => cardId))].sort((a, b) => a - b);
                for (const cardId of cardIds) {
                    await tx.lockBalance(contextId, cardId);
                    InstallmentPolicy.assertCardAcceptsReversal(await tx.findCardById(contextId, cardId));
                }
                InstallmentPolicy.assertCanDiscard(parcels, await tx.hasInvoicePayment(contextId, windows));

                await tx.adjustValues({
                    id,
                    contextId,
                    subcategoryId: installment.parentId,
                    cardId: null,
                    updates: [],
                    cancellations: parcels.map(({ accrualEntryId, transferEntryId }) => ({ accrualEntryId, transferEntryId })),
                    additions: [],
                });
                // Sem parcela lançada, o contrato voltaria a valer como mês a mês: ele zera junto.
                const contract = await tx.findContract(id, contextId);
                const deltas = contract ? buildAgreementAmountAdjustmentDeltas(contract.amountEntries, [{ date: parcels[0].refDate, amount: 0 }], "Cadastro excluído") : [];
                for (const { amount, effectiveAt, reason } of deltas) await tx.addAmountEntry({ agreementId: id, delta: amount, effectiveAt, reason });

                // Por último: conta arquivada não recebe estorno.
                await tx.archiveAccount(id, contextId);
            });
            return success(undefined);
        });
}
