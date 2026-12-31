import { Archive, Plus } from "lucide-react";
import type { WalletsOverviewCommand } from "./types";

export const WALLETS_OVERVIEW_COMMANDS: WalletsOverviewCommand[] = [
  {
    id: "wallets-new",
    label: "Nova carteira",
    icon: Plus,
    href: (ctx) => ctx.createHref,
  },
  {
    id: "wallets-archived",
    label: "Carteiras arquivadas",
    icon: Archive,
    href: (ctx) => ctx.archivedHref,
  },
];
