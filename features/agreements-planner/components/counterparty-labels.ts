import type { CycleDirection } from "@/domain/cycles/models/cycle-list-item.schema";
import type { PlannerCounterparty } from "@/features/agreements-planner/types";

/** "para Marina", no ciclo a pagar, ou "de Tiago", no ciclo a receber. */
export const counterpartyLabel = ({ party }: PlannerCounterparty, direction: CycleDirection) =>
    `${direction === "DEBIT" ? "para" : "de"} ${party.name}`;

/** Quando o recebimento é registrado, do ponto de vista de quem usa. */
export function counterpartyModeLabel({ party, mode }: PlannerCounterparty, direction: CycleDirection): string {
    if (direction === "DEBIT") {
        return mode === "AUTO"
            ? `O recebimento de ${party.name} é registrado junto com o seu pagamento`
            : `Depois que você pagar, ${party.name} ainda confirma o recebimento`;
    }
    return mode === "AUTO"
        ? `O recebimento é registrado quando ${party.name} pagar`
        : `Depois que ${party.name} pagar, você confirma o recebimento`;
}
