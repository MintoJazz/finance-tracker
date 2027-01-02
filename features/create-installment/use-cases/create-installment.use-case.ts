import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { isClassificationEmpty, type CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { assertPaymentMethod, type PaymentMethodPorts } from "@/domain/operations/core/assert-payment-method";
import type { InvoicePart } from "@/domain/cycles/core/itemize-invoices";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { resolveTotalAmount } from "@/domain/installments/core/installment-amount-mode";
import { InstallmentDomainError } from "@/domain/installments/core/installment-errors";
import { placeInInvoice } from "@/domain/installments/core/place-in-invoice";
import { firstInvoiceOf } from "@/domain/installments/models/installment-form.schema";
import { buildInstallmentSchedule } from "@/domain/installments/core/installment-schedule";
import { installmentTypeFor } from "@/domain/installments/core/installment-status";
import type { CreateInstallmentRepositoryDTO } from "@/domain/installments/models/installment-records";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { CreateInstallmentResult, InstallmentFormValues } from "../schemas/create-installment.schema";

export type CreateInstallmentTx = PaymentMethodPorts & {
    /** O período da fatura do cartão que contém a data. */
    findCyclePeriod: (cardId: number, date: string) => Promise<CycleRange | null>;
    /** Tira do valor não detalhado das faturas do cartão o que vai ser lançado (`define-invoice-amount`). */
    itemizeInvoices: (contextId: number, cardId: number, parts: InvoicePart[]) => Promise<void>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    create: (data: CreateInstallmentRepositoryDTO) => Promise<CreateInstallmentResult>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
};

export type CreateInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<CreateInstallmentTx>;
};

/** O dia da 1ª parcela na fatura escolhida ou na da compra. O período é o que o servidor calcula, não o que veio do cliente. */
async function resolveFirstDate(tx: CreateInstallmentTx, cardId: number, data: InstallmentFormValues): Promise<string> {
    const period = await tx.findCyclePeriod(cardId, firstInvoiceOf(data)?.from ?? data.purchaseDate);
    if (!period) throw new InstallmentDomainError("Fatura não encontrada para este cartão. Escolha outra fatura.", "INVOICE_NOT_FOUND");
    return placeInInvoice(data.purchaseDate, period);
}

export function makeCreateInstallment({ findSpaceAccess, runInTransaction }: CreateInstallmentDeps) {
    return (session: Session, data: InstallmentFormValues): Promise<Result<CreateInstallmentResult>> =>
        runWithSpaceAccess(session, { useCase: "CreateInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para criar parcelamentos neste contexto!" }, findSpaceAccess, async () => {
            const { contextId } = session;
            // Meio de pagamento, categoria, subcategoria, parcelamento e regra de baixa na mesma transação.
            return success(
                await runInTransaction(async (tx) => {
                    const { paymentMethod } = data;
                    if (paymentMethod) assertPaymentMethod("PAY", paymentMethod, paymentMethod.kind === "WALLET" ? await tx.findWallet(paymentMethod.id, contextId) : await tx.findCard(paymentMethod.id, contextId));
                    const type = installmentTypeFor(paymentMethod);
                    const cardId = type === "INVOICE" && paymentMethod ? paymentMethod.id : null;
                    const firstDate = cardId === null ? data.purchaseDate : await resolveFirstDate(tx, cardId, data);
                    const schedule = buildInstallmentSchedule({ firstDate, purchaseDate: data.purchaseDate, total: resolveTotalAmount(data), count: data.totalInstallments });

                    // Mês a mês, a categoria pode ficar para o primeiro pagamento (DEC-045).
                    const subcategoryId = type === "MONTHLY" && isClassificationEmpty(data) ? null : await tx.resolveSubcategoryId(contextId, data);
                    // Antes de lançar: a parcela que já estava no total da fatura sai do valor não detalhado (DIR-DOM-044).
                    if (data.inInvoiceTotal && cardId !== null) await tx.itemizeInvoices(contextId, cardId, schedule.map(({ date, amount }) => ({ day: date, amount })));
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
