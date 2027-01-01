import { EntityDrawer, ProgressSummary, toPercent } from "@/components/entity-drawer";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { formatMoney } from "@/lib/formatters";
import { CYCLE_SETTLEMENT_LABELS, resolveCycleMainAmount } from "../../themes/cycle-status";

/**
 * Pago × em aberto do ciclo. No pago em parte o topo já mostra o que falta, e o resumo complementa
 * com o total, sem repeti-lo (DIR-UX-011).
 */
export function CyclePaymentSummary({ item, paid }: { item: CycleListItem; paid: number }) {
    const { total } = resolveCycleMainAmount(item);
    // Sem valor definido não há parte paga nem em aberto para comparar.
    if (item.amount === null) return null;
    return (
        <EntityDrawer.Summary>
            <ProgressSummary
                start={{ label: CYCLE_SETTLEMENT_LABELS[item.direction].amount, value: formatMoney(paid) }}
                end={total === null ? { label: "Em aberto", value: formatMoney(item.remaining) } : { label: "Total", value: formatMoney(total) }}
                percent={toPercent(paid, item.amount)}
                tone="success"
            />
        </EntityDrawer.Summary>
    );
}
