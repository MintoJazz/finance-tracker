import type { DirectEntryRecord } from "@/domain/movements/models/direct-entry.schema";

/** Data civil gravada ao meio-dia UTC, como as demais escritas do razão: não vira o dia em nenhum fuso. */
function civilToEntryDate(civil: string): Date {
    return new Date(`${civil}T12:00:00.000Z`);
}

/** Fronteira do banco (`DIR-ARQ-002`): o lançamento pronto vira o dado do `entry.create`. */
export function toDirectEntryCreateData(entry: DirectEntryRecord) {
    return {
        description: entry.description,
        type: entry.type,
        dueDate: civilToEntryDate(entry.dueDate),
        competanceDate: civilToEntryDate(entry.competenceDate),
        movements: { create: entry.movements.map(({ balanceId, amount, direction }) => ({ balanceId, amount, direction })) },
    };
}
