import {
    Archive,
    ArchiveRestore,
    CalendarClock,
    CircleSlash,
    CreditCard,
    Edit,
    ExternalLink,
    SlidersHorizontal,
    Tag,
    Trash2,
} from "lucide-react";
import {
    canArchiveInstallment,
    canCloseInstallment,
    canDiscardInstallment,
    canRestoreInstallment,
    isFullyConsolidated,
} from "@/domain/installments/core/installment-status";
import type { InstallmentPanelCommand } from "./types";

export const INSTALLMENT_PANEL_COMMANDS: InstallmentPanelCommand[] = [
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
        id: "change-category",
        label: "Trocar categoria",
        icon: Tag,
        href: (ctx) => ctx.changeCategoryHref,
        hidden: (ctx) => ctx.item.isArchived || !ctx.item.category,
    },
    {
        id: "choose-category",
        label: "Escolher categoria",
        icon: Tag,
        href: (ctx) => ctx.changeCategoryHref,
        hidden: (ctx) => ctx.item.isArchived || Boolean(ctx.item.category),
    },
    {
        id: "adjust-values",
        label: "Ajustar valores e parcelas",
        icon: SlidersHorizontal,
        href: (ctx) => ctx.adjustValuesHref,
        hidden: (ctx) => ctx.item.isArchived,
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "adjust-deadlines",
        label: "Ajustar vencimento",
        icon: CalendarClock,
        href: (ctx) => ctx.adjustDeadlinesHref,
        hidden: (ctx) =>
            ctx.item.isArchived ||
            ctx.item.type !== "MONTHLY",
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "change-card",
        label: "Trocar cartão",
        icon: CreditCard,
        href: (ctx) => ctx.changeCardHref,
        hidden: (ctx) =>
            ctx.item.isArchived ||
            ctx.item.type !== "INVOICE",
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "archive",
        label: "Arquivar",
        icon: Archive,
        onClick: (ctx) => ctx.onArchive(ctx.item),
        hidden: (ctx) => !canArchiveInstallment(ctx.item),
    },
    {
        id: "restore",
        label: "Desarquivar",
        icon: ArchiveRestore,
        onClick: (ctx) => ctx.onRestore(ctx.item),
        hidden: (ctx) => !canRestoreInstallment(ctx.item),
    },
    {
        id: "close",
        label: "Encerrar",
        icon: CircleSlash,
        variant: "destructive",
        onClick: (ctx) => ctx.onClose(ctx.item),
        hidden: (ctx) => !canCloseInstallment(ctx.item),
    },
    {
        id: "discard",
        label: "Excluir",
        icon: Trash2,
        variant: "destructive",
        onClick: (ctx) => ctx.onDiscard(ctx.item),
        hidden: (ctx) => !canDiscardInstallment(ctx.item),
    },
];
