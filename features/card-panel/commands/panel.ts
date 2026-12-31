import { Archive, ArchiveRestore, CalendarClock, CreditCard, Edit, ExternalLink, SlidersHorizontal } from "lucide-react";
import type { CardPanelCommand } from "./types";

// Cartão arquivado não recebe compra nem se altera (DIR-DOM-010): sobram abrir a página e desarquivar.
export const CARD_PANEL_COMMANDS: CardPanelCommand[] = [
  {
    id: "open-page",
    label: "Abrir página completa",
    icon: ExternalLink,
    href: (ctx) => ctx.pageHref,
  },
  {
    id: "expense",
    label: "Comprar",
    icon: CreditCard,
    hidden: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.purchaseHref,
  },
  {
    id: "adjust-limit",
    label: "Ajustar limite",
    icon: SlidersHorizontal,
    hidden: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.adjustLimitHref,
  },
  {
    id: "adjust-deadlines",
    label: "Ajustar prazos",
    icon: CalendarClock,
    hidden: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.adjustDeadlinesHref,
  },
  {
    id: "edit",
    label: "Editar",
    icon: Edit,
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
