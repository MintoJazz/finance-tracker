import type { CycleWaiver, EntryRecord } from "@/domain/movements/models/entry.schema";

/**
 * A dispensa de um ciclo: um ajuste de valor zero na conta do acordo, o único ajuste assim (`DIR-DB-028`).
 * Sem contrapartida, porque nenhum valor muda de lugar.
 */
export function buildCycleWaiver({ balanceId, description, dueDate, competenceDate }: CycleWaiver): EntryRecord {
    return { type: "ADJUSTMENT", description: description.trim(), dueDate, competenceDate, movements: [{ balanceId, amount: 0, direction: "CREDIT" }] };
}
