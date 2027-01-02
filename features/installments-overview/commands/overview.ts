import { Archive, Plus } from "lucide-react";
import type { InstallmentsOverviewCommand } from "./types";

export const INSTALLMENTS_OVERVIEW_COMMANDS: InstallmentsOverviewCommand[] = [
    {
        id: "installments-new",
        label: "Novo parcelamento",
        icon: Plus,
        href: (ctx) => ctx.createHref,
    },
    {
        id: "installments-archived",
        label: "Parcelamentos arquivados",
        icon: Archive,
        href: (ctx) => ctx.archivedHref,
    },
];
