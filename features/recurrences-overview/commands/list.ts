import { Archive, CalendarClock, Edit, Eye, Power, PowerOff, SlidersHorizontal } from "lucide-react";
import type { RecurrenceListCommand } from "./types";

// Sem "restaurar": esta lista não mostra arquivadas (ver `archived-recurrences/commands/list`).
export const RECURRENCE_LIST_COMMANDS: RecurrenceListCommand[] = [
    {
        id: "view",
        label: "Ver detalhes",
        icon: Eye,
        onClick: (ctx) => ctx.onView(ctx.item),
    },
    {
        id: "edit",
        label: "Editar",
        icon: Edit,
        href: (ctx) => ctx.editHref(ctx.item),
    },
    {
        id: "adjust-amount",
        label: "Ajustar valor",
        icon: SlidersHorizontal,
        href: (ctx) => ctx.adjustAmountHref(ctx.item),
        disabled: (ctx) => !ctx.item.isActive,
    },
    {
        id: "adjust-deadlines",
        label: "Ajustar prazos",
        icon: CalendarClock,
        href: (ctx) => ctx.adjustDeadlinesHref(ctx.item),
        disabled: (ctx) => !ctx.item.isActive,
    },
    {
        id: "deactivate",
        label: "Desativar",
        icon: PowerOff,
        onClick: (ctx) => ctx.onSetActive(ctx.item, false),
        hidden: (ctx) => !ctx.item.isActive,
    },
    {
        id: "activate",
        label: "Ativar",
        icon: Power,
        onClick: (ctx) => ctx.onSetActive(ctx.item, true),
        hidden: (ctx) => ctx.item.isActive,
    },
    {
        id: "archive",
        label: "Arquivar",
        icon: Archive,
        variant: "destructive",
        onClick: (ctx) => ctx.onArchive(ctx.item),
    },
];
