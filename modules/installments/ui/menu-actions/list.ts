import {
    Archive,
    CalendarClock,
    CreditCard,
    Edit,
    Eye,
    SlidersHorizontal,
    Tag,
} from "lucide-react";
import { isFullyConsolidated } from "@/modules/installments/models/schemas/installment-item.schema";
import type { InstallmentItemAction } from "./types";

export const INSTALLMENT_LIST_ACTIONS: InstallmentItemAction[] = [
    {
        id: "view",
        label: "Ver detalhes",
        icon: Eye,
        onClick: (ctx) => ctx.onView?.(ctx.item),
        hidden: (ctx) => !ctx.onView,
    },
    {
        id: "edit",
        label: "Editar nome",
        icon: Edit,
        onClick: (ctx) => ctx.onEdit?.(ctx.item),
        hidden: (ctx) => !ctx.onEdit || ctx.item.isArchived,
    },
    {
        id: "change-category",
        label: "Trocar categoria",
        icon: Tag,
        onClick: (ctx) => ctx.onChangeCategory?.(ctx.item),
        hidden: (ctx) => !ctx.onChangeCategory || ctx.item.isArchived,
    },
    {
        id: "adjust-values",
        label: "Ajustar valores e parcelas",
        icon: SlidersHorizontal,
        onClick: (ctx) => ctx.onAdjustValues?.(ctx.item),
        hidden: (ctx) => !ctx.onAdjustValues || ctx.item.isArchived,
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "adjust-deadlines",
        label: "Ajustar vencimento",
        icon: CalendarClock,
        onClick: (ctx) => ctx.onAdjustDeadlines?.(ctx.item),
        hidden: (ctx) =>
            !ctx.onAdjustDeadlines ||
            ctx.item.isArchived ||
            ctx.item.type !== "MONTHLY",
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "change-card",
        label: "Trocar cartão",
        icon: CreditCard,
        onClick: (ctx) => ctx.onChangeCard?.(ctx.item),
        hidden: (ctx) =>
            !ctx.onChangeCard ||
            ctx.item.isArchived ||
            ctx.item.type !== "INVOICE",
        disabled: (ctx) => isFullyConsolidated(ctx.item),
    },
    {
        id: "archive",
        label: "Arquivar",
        icon: Archive,
        variant: "destructive",
        onClick: (ctx) => ctx.onArchive?.(ctx.item),
        hidden: (ctx) => !ctx.onArchive || ctx.item.isArchived,
    },
];
