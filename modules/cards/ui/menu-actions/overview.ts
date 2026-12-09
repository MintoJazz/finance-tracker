import { Archive, Plus } from "lucide-react";
import type { CardOverviewAction } from "./types";

export const CARD_OVERVIEW_ACTIONS: CardOverviewAction[] = [
    {
        id: "cards-new",
        label: "Novo cartão",
        icon: Plus,
        onClick: (ctx) => ctx.onCreate(),
    },
    {
        id: "cards-archived",
        label: "Cartões arquivados",
        icon: Archive,
        href: "/cards/archived",
    },
];
