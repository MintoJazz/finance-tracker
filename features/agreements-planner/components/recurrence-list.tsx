import { AmountSpan } from "@/components/amount-span";
import { EntityAvatar } from "@/components/entity-avatar";
import { ItemActions, ItemContent, ItemMedia } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { formatRecurrenceFrequency } from "@/domain/recurrences/ui/themes/recurrence";
import type { PlannerRecurrence } from "@/features/agreements-planner/types";
import { FlushItem, FlushItemTitle } from "./flush-item";

interface Props {
    items: PlannerRecurrence[];
    onSetEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
}

/** Uma linha por recorrência não arquivada, com o valor e o interruptor gravado nela. */
export function RecurrenceList({ items, onSetEnabled }: Props) {
    return (
        <ul className="divide-y divide-border">
            {items.map(({ recurrence, isEnabled }) => (
                <li key={recurrence.id}>
                    <FlushItem className="gap-3">
                        <ItemMedia>
                            <EntityAvatar {...recurrence} dimmed={!isEnabled} />
                        </ItemMedia>
                        <ItemContent className="min-w-0">
                            <FlushItemTitle title={recurrence.name}>{recurrence.name}</FlushItemTitle>
                            {/* `div`, e não `ItemDescription`, que é um parágrafo: o valor é um bloco. */}
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <AmountSpan
                                    amount={recurrence.currentAmount}
                                    isPositive={isEnabled && recurrence.direction === "CREDIT"}
                                    isNegative={isEnabled && recurrence.direction === "DEBIT"}
                                    isCancelled={!isEnabled}
                                />
                                <span className="truncate">• {formatRecurrenceFrequency(recurrence)}</span>
                            </div>
                        </ItemContent>
                        <ItemActions>
                            <Switch
                                checked={isEnabled}
                                onCheckedChange={(checked) => onSetEnabled(recurrence, checked)}
                                aria-label={`Projetar ${recurrence.name}`}
                            />
                        </ItemActions>
                    </FlushItem>
                </li>
            ))}
        </ul>
    );
}
