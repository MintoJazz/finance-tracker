import { resolveEffectiveRule } from "@/domain/agreements/core/agreement-ledger";
import type { AgreementContract } from "@/domain/agreements/models/agreement.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import { planMonthlyDueDayAdjustment } from "@/domain/installments/core/installment-deadlines-plan";
import type { InstallmentParcelStatusRecord, InstallmentRecord } from "@/domain/installments/models/installment-records";
import { civilToLocalNoon } from "@/lib/civil-date";
import type { AdjustInstallmentDeadlinesInput, AdjustInstallmentDeadlinesResult } from "../schemas/adjust-installment-deadlines.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";

export type AdjustInstallmentDeadlinesTx = {
    /** Põe o ajuste em fila com o pagamento, que lança a parcela. */
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelStatusRecord[]>;
    findContract: (balanceId: number, contextId: number) => Promise<AgreementContract | null>;
    saveRule: (rule: {
        agreementId: number;
        effectiveFrom: string;
        dueDay: number;
        dueMonth: number | null;
        closingDay: number | null;
        closingMonth: number | null;
    }) => Promise<void>;
    deleteRulesAfter: (agreementId: number, after: string) => Promise<void>;
    updateEndsAt: (agreementId: number, endsAt: string) => Promise<void>;
};

export type AdjustInstallmentDeadlinesDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<AdjustInstallmentDeadlinesTx>;
};

export function makeAdjustInstallmentDeadlines({ findSpaceAccess, runInTransaction }: AdjustInstallmentDeadlinesDeps) {
    return (session: Session, { id, dueDay }: AdjustInstallmentDeadlinesInput): Promise<Result<AdjustInstallmentDeadlinesResult>> =>
        runWithSpaceAccess(session, { useCase: "AdjustInstallmentDeadlines", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;

            return success(
                await runInTransaction(async (tx) => {
                    await tx.lockBalance(contextId, id);
                    const existing = await tx.findByIdAndContextId(id, contextId);
                    if (!existing) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
                    InstallmentPolicy.assertNotArchived(existing.isArchived);

                    const parcels = await tx.listParcelsStatus(id, contextId);
                    const isInvoice = parcels.some((parcel) => parcel.transferEntryId !== null || parcel.cardId !== null);
                    InstallmentPolicy.assertCanAdjustDueDay(isInvoice ? "INVOICE" : "MONTHLY");

                    const consolidated = parcels.filter((p) => p.isConsolidated);
                    const open = parcels.filter((p) => !p.isConsolidated);
                    InstallmentPolicy.assertHasOpenParcels(consolidated.length, parcels.length);

                    const firstOpen = open[0];
                    const lastParcel = parcels[parcels.length - 1];
                    const lastConsolidated = consolidated.at(-1);
                    const preview = planMonthlyDueDayAdjustment({
                        nextDueDate: firstOpen.refDate,
                        endsAt: lastParcel.refDate,
                        openCount: open.length,
                        newDueDay: dueDay,
                    });
                    const effectiveFrom = firstOpen.refDate;
                    const newEndsAt = preview.newEndsAt ?? lastParcel.refDate;
                    // Regras futuras só saem na cauda aberta: nunca alcançam parcela consolidada.
                    const pruneAfter =
                        lastConsolidated && lastConsolidated.refDate > effectiveFrom ? lastConsolidated.refDate : effectiveFrom;

                    const contract = await tx.findContract(id, contextId);
                    if (!contract) throw new InstallmentDomainError("Acordo do parcelamento não encontrado.", "AGREEMENT_NOT_FOUND");

                    // Versão nova da regra (DIR-DB-018), preservando o dia de fechamento vigente.
                    const current = resolveEffectiveRule(contract.rules, civilToLocalNoon(effectiveFrom));
                    await tx.saveRule({
                        agreementId: id,
                        effectiveFrom,
                        dueDay,
                        closingDay: current?.closingDay ?? null,
                        dueMonth: null,
                        closingMonth: null,
                    });
                    await tx.deleteRulesAfter(id, pruneAfter);
                    if (contract.endsAt !== newEndsAt) await tx.updateEndsAt(id, newEndsAt);

                    return {
                        id,
                        dueDay,
                        effectiveFrom,
                        affectedCount: preview.affectedCount,
                        newNextDueDate: preview.newNextDueDate,
                        newEndsAt: preview.newEndsAt,
                    };
                }),
            );
        });
}
