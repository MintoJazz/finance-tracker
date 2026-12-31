import { Archive, Plus } from "lucide-react";
import type { RecurrencesOverviewCommand } from "./types";

export const RECURRENCES_OVERVIEW_COMMANDS: RecurrencesOverviewCommand[] = [
    {
        id: "recurrences-new",
        label: "Nova recorrência",
        icon: Plus,
        href: (ctx) => ctx.createHref,
    },
    {
        id: "recurrences-archived",
        label: "Recorrências arquivadas",
        icon: Archive,
        href: (ctx) => ctx.archivedHref,
    },
];
