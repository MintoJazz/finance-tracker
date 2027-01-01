import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { assertPaymentMethod, type PaymentMethodPorts } from "@/domain/operations/core/assert-payment-method";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { NewRecurrence } from "@/domain/recurrences/models/recurrence-form.schema";
import type { RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CreateRecurrenceFormValues } from "../schemas/create-recurrence.schema";

export type CreateRecurrenceTx = PaymentMethodPorts & {
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    create: (data: NewRecurrence) => Promise<RecurrenceRef>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
};

export type CreateRecurrenceDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<CreateRecurrenceTx>;
};

export function makeCreateRecurrence({ findSpaceAccess, runInTransaction }: CreateRecurrenceDeps) {
    return (session: Session, { hasPaymentMethod, paymentMethod: chosenMethod, hasCategory, hasAmount, amount, ...data }: CreateRecurrenceFormValues): Promise<Result<RecurrenceRef>> =>
        runWithSpaceAccess(session, { useCase: "CreateRecurrence", permission: "canManageBalances", deniedMessage: "Sem permissão para criar recorrências neste contexto!" }, findSpaceAccess, async () =>
            // Meio de pagamento, categoria, subcategoria e recorrência na mesma transação.
            success(
                await runInTransaction(async (tx) => {
                    // Sem meio de pagamento, cada pagamento o escolhe (DEC-039).
                    const paymentMethod = hasPaymentMethod ? chosenMethod : null;
                    if (paymentMethod) {
                        const account = paymentMethod.kind === "WALLET" ? await tx.findWallet(paymentMethod.id, session.contextId) : await tx.findCard(paymentMethod.id, session.contextId);
                        assertPaymentMethod(data.direction === "CREDIT" ? "RECEIVE" : "PAY", paymentMethod, account);
                    }
                    // Sem categoria, o primeiro pagamento a pede (DEC-039).
                    const subcategoryId = hasCategory ? await tx.resolveSubcategoryId(session.contextId, data) : null;
                    // Sem valor, cada pagamento o informa (DEC-042).
                    const recurrence = await tx.create({ ...data, amount: hasAmount ? amount : null, contextId: session.contextId, subcategoryId });
                    // Só a sugestão; cada ciclo é gravado quando acontece (DIR-DB-050).
                    if (paymentMethod) await tx.saveSettlementRule({ agreementId: recurrence.id, destinationBalanceId: paymentMethod.id, mode: "AUTO", effectiveFrom: data.startDate });
                    return recurrence;
                }),
            ),
        );
}
