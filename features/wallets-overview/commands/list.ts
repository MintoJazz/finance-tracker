import { Archive, Edit, Eye } from "lucide-react";
import type { WalletItemAction } from "./types";

export const WALLET_VIEW_ACTION_ID = "view";

export const WALLET_LIST_ACTIONS: WalletItemAction[] = [
    {
        id: WALLET_VIEW_ACTION_ID,
        label: "Ver detalhes",
        icon: Eye,
        onClick: (ctx) => ctx.onView?.(ctx.item),
        hidden: (ctx) => !ctx.onView,
    },
    {
        id: "edit",
        label: "Editar",
        icon: Edit,
        onClick: (ctx) => ctx.onEdit(ctx.item),
    },
    {
        id: "archive",
        label: "Arquivar",
        icon: Archive,
        variant: "destructive",
        onClick: (ctx) => ctx.onArchive(ctx.item),
        hidden: (ctx) => ctx.item.isArchived,
    },
];
