import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import { buildInstallmentSchedule } from "@/domain/installments/core/installment-schedule";
import type { CreateInstallmentRepositoryDTO, InstallmentCardRecord } from "@/domain/installments/models/installment-records";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CreateInstallmentResult, InstallmentFormValues } from "../schemas/create-installment.schema";

export type CreateInstallmentTx = {
    findCardById: (contextId: number, cardId: number) => Promise<InstallmentCardRecord | null>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    create: (data: CreateInstallmentRepositoryDTO) => Promise<CreateInstallmentResult>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
};

export type CreateInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<CreateInstallmentTx>;
};

export function makeCreateInstallment({ findSpaceAccess, runInTransaction }: CreateInstallmentDeps) {
    return (session: Session, data: InstallmentFormValues): Promise<Result<CreateInstallmentResult>> =>
        runWithSpaceAccess(session, { useCase: "CreateInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para criar parcelamentos neste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            const schedule = buildInstallmentSchedule({
                firstDate: data.purchaseDate,
                total: data.totalAmount,
                count: data.totalInstallments,
            });

            // Cartão, categoria, subcategoria, parcelamento e regra de baixa na mesma transação.
            return success(
                await runInTransaction(async (tx) => {
                    let cardId: number | null = null;
                    if (data.type === "INVOICE") {
                        if (data.cardId == null) {
                            throw new InstallmentDomainError("Selecione o cartão da fatura.", "CARD_REQUIRED");
                        }
                        cardId = InstallmentPolicy.validateCard(await tx.findCardById(contextId, data.cardId)).id;
                    }

                    const subcategoryId = await tx.resolveSubcategoryId(contextId, data);
                    const installment = await tx.create({ contextId, name: data.name, type: data.type, subcategoryId, cardId, schedule });

                    // Regra de baixa: o cartão que paga, desde a 1ª parcela (DIR-DB-050).
                    if (cardId !== null) {
                        await tx.saveSettlementRule({
                            agreementId: installment.id,
                            destinationBalanceId: cardId,
                            mode: "AUTO",
                            effectiveFrom: schedule[0].date,
                        });
                    }

                    return installment;
                }),
            );
        });
}
