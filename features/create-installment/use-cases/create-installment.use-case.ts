import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { isClassificationEmpty, type CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { assertPaymentMethod, type PaymentMethodPorts } from "@/domain/operations/core/assert-payment-method";
import { buildInstallmentSchedule } from "@/domain/installments/core/installment-schedule";
import { installmentTypeFor } from "@/domain/installments/core/installment-status";
import type { CreateInstallmentRepositoryDTO } from "@/domain/installments/models/installment-records";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CreateInstallmentResult, InstallmentFormValues } from "../schemas/create-installment.schema";

export type CreateInstallmentTx = PaymentMethodPorts & {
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

            // Meio de pagamento, categoria, subcategoria, parcelamento e regra de baixa na mesma transação.
            return success(
                await runInTransaction(async (tx) => {
                    const { paymentMethod } = data;
                    if (paymentMethod) assertPaymentMethod("PAY", paymentMethod, paymentMethod.kind === "WALLET" ? await tx.findWallet(paymentMethod.id, contextId) : await tx.findCard(paymentMethod.id, contextId));
                    const type = installmentTypeFor(paymentMethod);
                    const cardId = type === "INVOICE" && paymentMethod ? paymentMethod.id : null;

                    // Mês a mês, a categoria pode ficar para o primeiro pagamento (DEC-045).
                    const subcategoryId = type === "MONTHLY" && isClassificationEmpty(data) ? null : await tx.resolveSubcategoryId(contextId, data);
                    const installment = await tx.create({ contextId, name: data.name, type, subcategoryId, cardId, schedule });

                    // Regra de baixa: o cartão das faturas ou a carteira sugerida, desde a 1ª parcela (DIR-DB-050).
                    if (paymentMethod) {
                        await tx.saveSettlementRule({
                            agreementId: installment.id,
                            destinationBalanceId: paymentMethod.id,
                            mode: "AUTO",
                            effectiveFrom: schedule[0].date,
                        });
                    }

                    return installment;
                }),
            );
        });
}
