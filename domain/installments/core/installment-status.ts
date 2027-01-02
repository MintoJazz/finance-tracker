import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type {
    InstallmentItemStatus,
    InstallmentSummary,
    InstallmentType,
} from "../models/installment.schema";

/** Em fatura quando as parcelas caem num cartão de crédito; caso contrário, mês a mês. */
export function resolveInstallmentType(
    cardBalanceId: number | null | undefined
): InstallmentType {
    return cardBalanceId != null ? "INVOICE" : "MONTHLY";
}

/** O tipo sai do meio de pagamento: cartão põe as parcelas na fatura; carteira ou nenhum, mês a mês (DIR-DOM-022). */
export function installmentTypeFor(method: Pick<PaymentMethodRef, "kind"> | null | undefined): InstallmentType {
    return method?.kind === "CREDIT" ? "INVOICE" : "MONTHLY";
}

export function isInstallmentPaid(
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments">
): boolean {
    return item.totalInstallments > 0 && item.paidInstallments >= item.totalInstallments;
}

export function getInstallmentStatus(
    item: Pick<
        InstallmentSummary,
        "paidInstallments" | "totalInstallments" | "isOverdue"
    >
): InstallmentItemStatus {
    // Atraso vence "quitado": totalmente faturado com fatura vencida e em aberto ainda é dívida.
    if (item.isOverdue) return "OVERDUE";
    if (isInstallmentPaid(item)) return "PAID";
    return "ACTIVE";
}

export function getRemainingInstallments(
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments">
): number {
    return Math.max(0, item.totalInstallments - item.paidInstallments);
}

/** Quantidade de parcelas ainda em aberto (mutáveis) respeitando a fronteira de consolidação. */
export function getOpenInstallmentsCount(
    item: Pick<InstallmentSummary, "consolidatedInstallments" | "totalInstallments">
): number {
    return Math.max(0, item.totalInstallments - item.consolidatedInstallments);
}

export function isFullyConsolidated(
    item: Pick<InstallmentSummary, "consolidatedInstallments" | "totalInstallments">
): boolean {
    return getOpenInstallmentsCount(item) === 0;
}

/** Encerrar serve enquanto há parcela em aberto (`DIR-DOM-041`). */
export function canCloseInstallment(
    item: Pick<InstallmentSummary, "isArchived" | "consolidatedInstallments" | "totalInstallments">
): boolean {
    return !item.isArchived && !isFullyConsolidated(item);
}

/** Excluir o cadastro errado: no cartão, sem parcela paga, quando encerrar deixaria a de fatura fechada. */
export function canDiscardInstallment(
    item: Pick<InstallmentSummary, "isArchived" | "type" | "paidInstallments" | "consolidatedInstallments">
): boolean {
    return !item.isArchived && item.type === "INVOICE" && item.paidInstallments === 0 && item.consolidatedInstallments > 0;
}

/** Só o quitado se arquiva. */
export function canArchiveInstallment(
    item: Pick<InstallmentSummary, "isArchived" | "paidInstallments" | "totalInstallments">
): boolean {
    return !item.isArchived && isInstallmentPaid(item);
}

/** O encerrado sem nenhuma parcela também fica arquivado, mas não volta. */
export function canRestoreInstallment(item: Pick<InstallmentSummary, "isArchived" | "totalInstallments">): boolean {
    return item.isArchived && item.totalInstallments > 0;
}

/** Saldo devedor exato em centavos: total menos o que já foi efetivamente pago. */
export function getRemainingAmount(
    item: Pick<InstallmentSummary, "totalAmount" | "paidAmount">
): number {
    return Math.max(0, item.totalAmount - item.paidAmount);
}

/** Progresso de 0 a 100. */
export function getInstallmentProgress(
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments">
): number {
    if (item.totalInstallments <= 0) return 0;
    return Math.min(
        100,
        Math.round((item.paidInstallments / item.totalInstallments) * 100)
    );
}
