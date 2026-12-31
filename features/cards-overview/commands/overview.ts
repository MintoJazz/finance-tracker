import { Archive, Plus } from "lucide-react";
import type { CardsOverviewCommand } from "./types";

export const CARDS_OVERVIEW_COMMANDS: CardsOverviewCommand[] = [
  {
    id: "cards-new",
    label: "Novo cartão",
    icon: Plus,
    href: (ctx) => ctx.createHref,
  },
  {
    id: "cards-archived",
    label: "Cartões arquivados",
    icon: Archive,
    href: (ctx) => ctx.archivedHref,
  },
];
