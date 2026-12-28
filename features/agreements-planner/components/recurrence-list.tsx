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
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <AmountSpan
                                amount={recurrence.currentAmount}
                                isPositive={isEnabled && recurrence.direction === "CREDIT"}
                                isNegative={isEnabled && recurrence.direction === "DEBIT"}
                                isCancelled={!isEnabled}
                            />
                            <span className="truncate">• {formatRecurrenceFrequency(recurrence)}</span>
                        </div>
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
