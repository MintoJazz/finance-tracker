import { EntityPicker } from "@/components/entity-picker";
import { formatRecurrenceFrequency } from "@/domain/recurrences/ui/themes/recurrence";
import type { PlannerRecurrence } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";

interface Props {
    items: PlannerRecurrence[];
    onSetEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
}

/** A mesma lista para o toque: a linha inteira liga e desliga, e a marca diz quais projetam. */
export function RecurrencePicker({ items, onSetEnabled }: Props) {
    const onChange = (enabledIds: number[]) => {
        const changed = items.find(({ recurrence, isEnabled }) => enabledIds.includes(recurrence.id) !== isEnabled);
        if (changed) onSetEnabled(changed.recurrence, !changed.isEnabled);
    };

    return (
        <EntityPicker<number>
            multiple
            searchable={false}
            items={items.map(({ recurrence }) => ({
                id: recurrence.id,
                title: recurrence.name,
                subtitle: `${recurrence.direction === "DEBIT" ? "Paga" : "Recebe"} ${formatMoney(recurrence.currentAmount)} • ${formatRecurrenceFrequency(recurrence)}`,
                icon: recurrence.icon,
                color: recurrence.color,
            }))}
            value={items.filter(({ isEnabled }) => isEnabled).map(({ recurrence }) => recurrence.id)}
            onChange={onChange}
            emptyMessage="Nenhuma recorrência cadastrada."
            // Quem rola é a gaveta.
            listClassName="max-h-none"
        />
    );
}
