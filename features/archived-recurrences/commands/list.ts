import { ArchiveRestore } from "lucide-react";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { Action } from "@/types/actions.types";

export interface ArchivedRecurrenceListContext {
    onRestore: (recurrence: RecurrenceSummary) => void;
}

type ArchivedRecurrenceCommandContext = ArchivedRecurrenceListContext & { item: RecurrenceSummary };

export const ARCHIVED_RECURRENCE_COMMANDS: Action<ArchivedRecurrenceCommandContext>[] = [
    {
        id: "restore",
        label: "Desarquivar",
        icon: ArchiveRestore,
        onClick: (ctx) => ctx.onRestore(ctx.item),
    },
];
