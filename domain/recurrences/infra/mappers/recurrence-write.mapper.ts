import { civilToUtcDate } from "@/lib/civil-date";
import type { NewRecurrence } from "../../models/recurrence-form.schema";

export type RecurrenceBalanceType = "PAYABLE" | "RECEIVABLE";

/** Despesa (DEBIT) é a pagar; Receita (CREDIT) é a receber. */
export function toBalanceType(
    direction: NewRecurrence["direction"]
): RecurrenceBalanceType {
    return direction === "CREDIT" ? "RECEIVABLE" : "PAYABLE";
}

/** Dados do `Agreement` (com regra de ciclo e, quando há um, o valor inicial) no formato aninhado do Prisma. */
export function buildAgreementCreate(data: NewRecurrence) {
    const startsAt = civilToUtcDate(data.startDate);
    const isYearly = data.frequency === "YEARLY";
    const hasClosing = data.hasCustomClosingDate;

    return {
        isActive: true,
        frequency: data.frequency,
        interval: 1,
        startsAt,
        endsAt: null,
        rules: {
            create: {
                effectiveFrom: startsAt,
                dueDay: data.dueDay,
                dueMonth: isYearly ? (data.dueMonth ?? null) : null,
                closingDay: hasClosing ? (data.closingDay ?? null) : null,
                closingMonth: isYearly && hasClosing ? (data.closingMonth ?? null) : null,
            },
        },
        // Sem valor definido não há linha no livro de valores: zero não é gravado (DIR-DB-019).
        ...(data.amount !== null && {
            amountEntries: {
                create: {
                    amount: data.amount,
                    effectiveAt: startsAt,
                    reason: "Valor inicial",
                },
            },
        }),
    };
}
