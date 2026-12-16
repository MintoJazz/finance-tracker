import { Archive, Edit, Eye } from "lucide-react";
import type { WalletListCommand } from "./types";

// Sem "restaurar": esta lista só mostra carteiras ativas (ver `archived-wallets/commands/list`).
export const WALLET_LIST_COMMANDS: WalletListCommand[] = [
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
    id: "archive",
    label: "Arquivar",
    icon: Archive,
    variant: "destructive",
    onClick: (ctx) => ctx.onArchive(ctx.item),
    hidden: (ctx) => ctx.item.isArchived,
  },
];
