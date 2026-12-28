import { AmountSpan } from "@/components/amount-span";
import { EntityAvatar } from "@/components/entity-avatar";
import { Switch } from "@/components/ui/switch";
import { formatRecurrenceFrequency } from "@/domain/recurrences/ui/themes/recurrence";
import type { PlannerRecurrence } from "@/features/agreements-planner/types";

interface Props {
    items: PlannerRecurrence[];
    onSetEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
}

/** Uma linha por recorrência não arquivada, com o valor e o interruptor gravado nela. */
export function RecurrenceList({ items, onSetEnabled }: Props) {
    return (
        <ul className="flex flex-col divide-y divide-border">
            {items.map(({ recurrence, isEnabled }) => (
                <li key={recurrence.id} className="flex items-center gap-3 px-3 py-2.5">
                    <EntityAvatar {...recurrence} dimmed={!isEnabled} />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium" title={recurrence.name}>
                            {recurrence.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{formatRecurrenceFrequency(recurrence)}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <AmountSpan
                            amount={recurrence.currentAmount}
                            isPositive={isEnabled && recurrence.direction === "CREDIT"}
                            isNegative={isEnabled && recurrence.direction === "DEBIT"}
                            isCancelled={!isEnabled}
                            className="text-xs"
                        />
                        <Switch
                            size="sm"
                            checked={isEnabled}
                            onCheckedChange={(checked) => onSetEnabled(recurrence, checked)}
                            aria-label={`Projetar ${recurrence.name}`}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}
