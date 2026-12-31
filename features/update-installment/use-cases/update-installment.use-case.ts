import { planPaymentMethodChange } from "@/domain/agreements/core/plan-payment-method-change";
import type { NewSettlementRuleVersion, SettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { assertPaymentMethod, type PaymentMethodPorts } from "@/domain/operations/core/assert-payment-method";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { InstallmentRecord, UpdateInstallmentNameRepositoryDTO, UpdateInstallmentNameRepositoryResult } from "@/domain/installments/models/installment-records";
import type { UpdateInstallmentInputValues, UpdateInstallmentResult } from "../schemas/update-installment.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type UpdateInstallmentTx = {
    findWallet: PaymentMethodPorts["findWallet"];
    findSettlementRule: (agreementId: number, contextId: number) => Promise<SettlementRuleVersion | null>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
    deleteSettlementRules: (agreementId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    updateName: (data: UpdateInstallmentNameRepositoryDTO) => Promise<UpdateInstallmentNameRepositoryResult>;
};

export type UpdateInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UpdateInstallmentTx>;
};

export function makeUpdateInstallment({ findSpaceAccess, runInTransaction }: UpdateInstallmentDeps) {
    return (session: Session, { id, name, syncEntryDescriptions, walletId }: UpdateInstallmentInputValues): Promise<Result<UpdateInstallmentResult>> =>
        runWithSpaceAccess(session, { useCase: "UpdateInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    if (walletId !== undefined) {
                        // Trocar o destino de uma fatura exige mover as parcelas: é outra ação.
                        const current = await tx.findSettlementRule(id, contextId);
                        if (current?.destinationType === "CREDIT") throw new InstallmentDomainError("Este parcelamento é pago na fatura. Para mudar o cartão, use Trocar cartão.", "INVALID_INSTALLMENT_TYPE");
                        const change = planPaymentMethodChange(current, walletId === null ? null : { id: walletId, kind: "WALLET" });
                        if (change.type === "REMOVE") await tx.deleteSettlementRules(id);
                        if (change.type === "SET") {
                            assertPaymentMethod("PAY", change.method, await tx.findWallet(change.method.id, contextId));
                            await tx.saveSettlementRule({ agreementId: id, destinationBalanceId: change.method.id, mode: "AUTO", effectiveFrom: toCivilString(new Date()) });
                        }
                    }

                    return tx.updateName({ id, contextId, oldName: existing.name, newName: name, syncEntryDescriptions });
                }),
            );
        });
}
