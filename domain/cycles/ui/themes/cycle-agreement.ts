import type { CycleAgreementType, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { cardHref, installmentHref, recurrenceHref } from "@/lib/routes";
import type { AccountLink, AccountType } from "@/types/account-link.types";
import { CYCLE_AGREEMENT_TYPE_LABELS } from "./cycle-status";

/** Página de cada tipo de acordo; `null` no pontual, que não tem página. A fatura abre no período dela. */
const AGREEMENT_ROUTES: Readonly<
    Record<CycleAgreementType, ((id: number, period: { from: string; to: string }) => string) | null>
> = {
    RECURRENCE: (id) => recurrenceHref(id),
    INSTALLMENT: (id) => installmentHref(id),
    CARD_INVOICE: cardHref,
    ONE_TIME: null,
};

/** A pagar e a receber abrem a mesma página, a da recorrência. */
const AGREEMENT_ACCOUNT_TYPES: Readonly<Record<Exclude<CycleAgreementType, "ONE_TIME">, AccountType>> = {
    RECURRENCE: "PAYABLE",
    INSTALLMENT: "INSTALLMENT",
    CARD_INVOICE: "CREDIT",
};

/** Página do acordo do ciclo, quando ele tem uma. */
export function resolveAgreementHref({ agreement, from, to }: CycleListItem): string | null {
    if (!agreement) return null;
    return AGREEMENT_ROUTES[agreement.type]?.(agreement.target.id, { from, to }) ?? null;
}

/** O acordo do ciclo como vínculo da gaveta (DIR-UX-013); `null` sem acordo ou sem página. */
export function toAgreementLink({ agreement, from, to }: CycleListItem): AccountLink | null {
    if (!agreement || agreement.type === "ONE_TIME") return null;

    return {
        type: AGREEMENT_ACCOUNT_TYPES[agreement.type],
        label: CYCLE_AGREEMENT_TYPE_LABELS[agreement.type],
        target: agreement.target,
        period: agreement.type === "CARD_INVOICE" ? { from, to } : null,
    };
}
