import { EntityAvatar } from "@/components/entity-avatar";
import { Switch } from "@/components/ui/switch";
import { formatRecurrenceFrequency } from "@/domain/recurrences/ui/themes/recurrence";
import type { PlannerRecurrence } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";

interface Props {
    items: PlannerRecurrence[];
    onSetEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
}

/** Uma linha por recorrência não arquivada, com o interruptor gravado nela. */
export function RecurrenceSwitches({ items, onSetEnabled }: Props) {
    if (items.length === 0) {
        return <p className="py-2 text-xs text-muted-foreground">Nenhuma recorrência cadastrada.</p>;
    }

    return (
        <ul className="flex flex-col divide-y divide-border">
            {items.map(({ recurrence, isEnabled }) => (
                <li key={recurrence.id} className="flex min-h-14 items-center gap-3 py-2">
                    <EntityAvatar {...recurrence} dimmed={!isEnabled} />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium" title={recurrence.name}>
                            {recurrence.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground tabular-nums">
                            {recurrence.direction === "DEBIT" ? "Paga" : "Recebe"} {formatMoney(recurrence.currentAmount)}{" "}
                            • {formatRecurrenceFrequency(recurrence)}
                        </p>
                    </div>
                    <Switch
                        checked={isEnabled}
                        onCheckedChange={(checked) => onSetEnabled(recurrence, checked)}
                        aria-label={`Projetar ${recurrence.name}`}
                    />
                </li>
            ))}
        </ul>
    );
}

/** "5 de 6 ativas". */
export function formatEnabledCount(items: PlannerRecurrence[]): string {
    return `${items.filter(({ isEnabled }) => isEnabled).length} de ${items.length} ativas`;
}
