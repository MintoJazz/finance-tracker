import {
    Archive,
    ArchiveRestore,
    CalendarClock,
    Edit,
    Eye,
    Power,
    PowerOff,
    SlidersHorizontal,
} from "lucide-react";
import type { RecurrenceItemAction } from "@/features/recurrences-overview/commands/types";

export const RECURRENCE_LIST_ACTIONS: RecurrenceItemAction[] = [
    {
        id: "view",
        label: "Ver detalhes",
        icon: Eye,
        onClick: (ctx) => ctx.onView?.(ctx.item),
        hidden: (ctx) => !ctx.onView,
    },
    {
        id: "edit",
        label: "Editar",
        icon: Edit,
        onClick: (ctx) => ctx.onEdit?.(ctx.item),
        hidden: (ctx) => !ctx.onEdit || ctx.item.isArchived,
    },
    {
        id: "adjust-amount",
        label: "Ajustar valor",
        icon: SlidersHorizontal,
        onClick: (ctx) => ctx.onAdjustAmount?.(ctx.item),
        hidden: (ctx) => !ctx.onAdjustAmount || ctx.item.isArchived,
        disabled: (ctx) => !ctx.item.isActive,
    },
    {
        id: "adjust-deadlines",
        label: "Ajustar prazos",
        icon: CalendarClock,
        onClick: (ctx) => ctx.onAdjustDeadlines?.(ctx.item),
        hidden: (ctx) => !ctx.onAdjustDeadlines || ctx.item.isArchived,
        disabled: (ctx) => !ctx.item.isActive,
    },
    {
        id: "deactivate",
        label: "Desativar",
        icon: PowerOff,
        onClick: (ctx) => ctx.onDeactivate?.(ctx.item),
        hidden: (ctx) =>
            !ctx.onDeactivate || ctx.item.isArchived || !ctx.item.isActive,
    },
    {
        id: "activate",
        label: "Ativar",
        icon: Power,
        onClick: (ctx) => ctx.onActivate?.(ctx.item),
        hidden: (ctx) =>
            !ctx.onActivate || ctx.item.isArchived || ctx.item.isActive,
    },
    {
        id: "archive",
        label: "Arquivar",
        icon: Archive,
        variant: "destructive",
        onClick: (ctx) => ctx.onArchive?.(ctx.item),
        hidden: (ctx) => !ctx.onArchive || ctx.item.isArchived,
    },
    {
        id: "restore",
        label: "Desarquivar",
        icon: ArchiveRestore,
        onClick: (ctx) => ctx.onRestore?.(ctx.item),
        hidden: (ctx) => !ctx.onRestore || !ctx.item.isArchived,
    },
];
