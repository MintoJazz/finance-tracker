import { renderActionIcon } from "@/components/actions/menu";
import { resolveActions } from "@/components/actions/resolve";
import { Button } from "@/components/ui/button";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceAvatar } from "@/domain/recurrences/ui/components/recurrence-avatar";
import { formatRecurrenceFrequency } from "@/domain/recurrences/ui/themes/recurrence";
import { ARCHIVED_RECURRENCE_COMMANDS, type ArchivedRecurrenceListContext } from "@/features/archived-recurrences/commands/list";
import { formatOptionalMoney } from "@/lib/formatters";

interface Props {
  items: RecurrenceSummary[];
  context: ArchivedRecurrenceListContext;
}

/** Recorrências arquivadas no desktop: tudo na linha, com a ação à mostra. */
export function ArchivedRecurrenceList({ items, context }: Props) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border">
      {items.map((recurrence) => (
        <li key={recurrence.id} className="flex items-center gap-3 px-3 py-2.5">
          <RecurrenceAvatar item={recurrence} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={recurrence.name}>
              {recurrence.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {formatOptionalMoney(recurrence.currentAmount)} · {formatRecurrenceFrequency(recurrence)}
            </p>
          </div>
          {resolveActions(ARCHIVED_RECURRENCE_COMMANDS, { ...context, item: recurrence }).map((action) => (
            <Button
              key={action.id}
              variant="outline"
              size="icon-sm"
              title={String(action.label)}
              aria-label={`${action.label} ${recurrence.name}`}
              onClick={() => void action.onClick?.()}
            >
              {renderActionIcon(action.icon, "size-4")}
            </Button>
          ))}
        </li>
      ))}
    </ul>
  );
}
