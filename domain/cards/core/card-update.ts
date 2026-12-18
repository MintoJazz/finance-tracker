import { DomainError } from "@/lib/domain-error";

/** Como o cartão está hoje; o que está agendado não conta, só é sinalizado. */
export interface CardTerms {
    limit: number;
    closingDay: number | null;
    dueDay: number | null;
    hasScheduledLimit: boolean;
}

export interface CardChange {
    name: string;
    limit: number;
    closingDay: number;
    dueDay: number;
}

/** O que a edição grava: o nome, a diferença de limite e os novos dias, quando mudaram. */
export function planCardUpdate(current: CardTerms, change: CardChange) {
    const limitDelta = change.limit - current.limit;
    // Linhas são deltas: uma linha agendada depois deslocaria o valor já combinado
    if (limitDelta !== 0 && current.hasScheduledLimit) {
        throw new DomainError("Já existe um ajuste agendado para depois dessa data.");
    }

    const { closingDay, dueDay } = change;
    const rulesChanged = current.closingDay !== closingDay || current.dueDay !== dueDay;

    return { name: change.name, limitDelta, rule: rulesChanged ? { closingDay, dueDay } : null };
}
