import { Archive, ArchiveRestore, CalendarClock, Edit, ExternalLink, Power, PowerOff, SlidersHorizontal } from "lucide-react";
import type { RecurrencePanelCommand } from "./types";

export const RECURRENCE_PANEL_COMMANDS: RecurrencePanelCommand[] = [
    {
        id: "open-page",
        label: "Abrir página completa",
        icon: ExternalLink,
        href: (ctx) => ctx.pageHref,
    },
    {
        id: "edit",
        label: "Editar",
        icon: Edit,
        href: (ctx) => ctx.editHref,
        hidden: (ctx) => ctx.item.isArchived,
    },
    {
        id: "adjust-amount",
        label: "Ajustar valor",
        icon: SlidersHorizontal,
        href: (ctx) => ctx.adjustAmountHref,
        hidden: (ctx) => ctx.item.isArchived,
        disabled: (ctx) => !ctx.item.isActive,
    },
    {
        id: "adjust-deadlines",
        label: "Ajustar prazos",
        icon: CalendarClock,
        href: (ctx) => ctx.adjustDeadlinesHref,
        hidden: (ctx) => ctx.item.isArchived,
        disabled: (ctx) => !ctx.item.isActive,
    },
    {
        id: "deactivate",
        label: "Desativar",
        icon: PowerOff,
        onClick: (ctx) => ctx.onSetActive(ctx.item, false),
        hidden: (ctx) => ctx.item.isArchived || !ctx.item.isActive,
    },
    {
        id: "activate",
        label: "Ativar",
        icon: Power,
        onClick: (ctx) => ctx.onSetActive(ctx.item, true),
        hidden: (ctx) => ctx.item.isArchived || ctx.item.isActive,
    },
    {
        id: "archive",
        label: "Arquivar",
        icon: Archive,
        variant: "destructive",
        onClick: (ctx) => ctx.onArchive(ctx.item),
        hidden: (ctx) => ctx.item.isArchived,
    },
    {
        id: "restore",
        label: "Desarquivar",
        icon: ArchiveRestore,
        onClick: (ctx) => ctx.onRestore(ctx.item),
        hidden: (ctx) => !ctx.item.isArchived,
    },
];
