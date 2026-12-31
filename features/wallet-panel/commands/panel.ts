import { Archive, ArchiveRestore, Edit, ExternalLink } from "lucide-react";
import type { WalletPanelCommand } from "./types";

export const WALLET_PANEL_COMMANDS: WalletPanelCommand[] = [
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
    // Carteira arquivada não é editável (DIR-DOM-010).
    hidden: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.editHref,
  },
  {
    id: "restore",
    label: "Desarquivar",
    icon: ArchiveRestore,
    hidden: (ctx) => !ctx.item.isArchived,
    onClick: (ctx) => ctx.onRestore(ctx.item),
  },
  {
    id: "archive",
    label: "Arquivar",
    icon: Archive,
    variant: "destructive",
    hidden: (ctx) => ctx.item.isArchived,
    onClick: (ctx) => ctx.onArchive(ctx.item),
  },
];
