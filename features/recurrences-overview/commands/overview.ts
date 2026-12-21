import { Archive, Plus } from "lucide-react";
import type { RecurrenceOverviewAction } from "@/features/recurrences-overview/commands/types";

export const RECURRENCE_OVERVIEW_ACTIONS: RecurrenceOverviewAction[] = [
    {
        id: "recurrences-new",
        label: "Nova recorrência",
        icon: Plus,
        onClick: (ctx) => ctx.onCreate(),
    },
    {
        id: "recurrences-archived",
        label: "Recorrências arquivadas",
        icon: Archive,
        href: "/recurrences/archived",
    },
];
