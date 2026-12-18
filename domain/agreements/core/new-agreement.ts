import { civilToUtcDate } from "@/lib/civil-date";
import type { AgreementFrequency } from "../models/agreement.schema";

export interface NewAgreement {
    /** Dia civil em que o contrato começa; a primeira regra vale a partir dele. */
    startsOn: string;
    endsOn?: string | null;
    frequency: AgreementFrequency;
    interval?: number;
    deadlines: { dueDay: number; dueMonth?: number | null; closingDay?: number | null; closingMonth?: number | null };
    /** Primeira linha do livro de valores. */
    initialAmount: { amount: number; effectiveAt: Date; reason: string };
}

/**
 * Montagem única do contrato: acordo, primeira regra e valor inicial, na forma aninhada em que
 * são gravados juntos com a conta. Cada consumidor informa só o que muda.
 */
export function buildNewAgreement(input: NewAgreement) {
    const startsAt = civilToUtcDate(input.startsOn);
    return {
        isActive: true,
        frequency: input.frequency,
        interval: input.interval ?? 1,
        startsAt,
        endsAt: input.endsOn ? civilToUtcDate(input.endsOn) : null,
        rules: {
            create: {
                effectiveFrom: startsAt,
                dueDay: input.deadlines.dueDay,
                dueMonth: input.deadlines.dueMonth ?? null,
                closingDay: input.deadlines.closingDay ?? null,
                closingMonth: input.deadlines.closingMonth ?? null,
            },
        },
        amountEntries: { create: input.initialAmount },
    };
}
