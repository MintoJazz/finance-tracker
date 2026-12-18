import { Archive, ArchiveRestore, CalendarClock, CreditCard, Edit, SlidersHorizontal } from "lucide-react";
import { operationHref } from "@/modules/operations/ui";
import type { CardProfileCommand } from "./types";

export const CARD_PROFILE_COMMANDS: CardProfileCommand[] = [
  {
    id: "expense",
    label: "Comprar",
    icon: CreditCard,
    disabled: (ctx) => ctx.item.isArchived,
    // Compra com o cartão já escolhido
    href: (ctx) => operationHref({ nature: "PAY", custodyBalanceId: ctx.item.id, custodyType: "CREDIT" }),
  },
  {
    id: "adjust-limit",
    label: "Limite",
    icon: SlidersHorizontal,
    disabled: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.adjustLimitHref(ctx.item),
  },
  {
    id: "adjust-deadlines",
    label: "Prazos",
    icon: CalendarClock,
    disabled: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.adjustDeadlinesHref(ctx.item),
  },
  {
    id: "edit",
    label: "Editar",
    icon: Edit,
    // Cartão arquivado não se altera (DIR-DOM-010).
    hidden: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.editHref(ctx.item),
  },
  {
    id: "archive",
    label: "Arquivar",
    icon: Archive,
    variant: "destructive",
    hidden: (ctx) => ctx.item.isArchived,
    onClick: (ctx) => ctx.onArchive(ctx.item),
  },
  {
    id: "restore",
    label: "Desarquivar",
    icon: ArchiveRestore,
    hidden: (ctx) => !ctx.item.isArchived,
    onClick: (ctx) => ctx.onRestore(ctx.item),
  },
];
