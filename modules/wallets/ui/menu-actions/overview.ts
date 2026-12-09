import { Archive, Plus } from "lucide-react";
import type { WalletOverviewAction } from "./types";

export const WALLET_OVERVIEW_ACTIONS: WalletOverviewAction[] = [
    {
        id: "wallets-new",
        label: "Nova carteira",
        icon: Plus,
        onClick: (ctx) => ctx.onCreate(),
    },
    {
        id: "wallets-archived",
        label: "Carteiras arquivadas",
        icon: Archive,
        href: "/wallets/archived",
    },
];
