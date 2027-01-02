import {
    Archive,
    CalendarClock,
    CircleSlash,
    CreditCard,
    Edit,
    Eye,
    SlidersHorizontal,
    Tag,
    Trash2,
} from "lucide-react";
import { canArchiveInstallment, canCloseInstallment, canDiscardInstallment, isFullyConsolidated } from "@/domain/installments/core/installment-status";
import type { InstallmentListCommand } from "./types";

export const INSTALLMENT_LIST_COMMANDS: InstallmentListCommand[] = [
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
        hidden: (ctx) => ctx.item.isArchived,
    },
    {
        id: "change-category",
        label: "Trocar categoria",
        icon: Tag,
        href: (ctx) => ctx.changeCategoryHref(ctx.item),
        hidden: (ctx) => ctx.item.isArchived || !ctx.item.category,
    },
    {
        id: "choose-category",
        label: "Escolher categoria",
        icon: Tag,
        href: (ctx) => ctx.changeCategoryHref(ctx.item),
        hidden: (ctx) => ctx.item.isArchived || Boolean(ctx.item.category),
    },
    {
        id: "adjust-values",
        label: "Ajustar valores e parcelas",
        icon: SlidersHorizontal,
        href: (ctx) => ctx.adjustValuesHref(ctx.item),
        hidden: (ctx) => ctx.item.isArchived,
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "adjust-deadlines",
        label: "Ajustar vencimento",
        icon: CalendarClock,
        href: (ctx) => ctx.adjustDeadlinesHref(ctx.item),
        hidden: (ctx) =>
            ctx.item.isArchived ||
            ctx.item.type !== "MONTHLY",
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "change-card",
        label: "Trocar cartão",
        icon: CreditCard,
        href: (ctx) => ctx.changeCardHref(ctx.item),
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
