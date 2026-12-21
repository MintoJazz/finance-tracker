import { Plus } from "lucide-react";
import type { InstallmentsOverviewCommand } from "./types";

export const INSTALLMENTS_OVERVIEW_COMMANDS: InstallmentsOverviewCommand[] = [
    {
        id: "installments-new",
        label: "Novo parcelamento",
        icon: Plus,
        href: (ctx) => ctx.createHref,
    },
];
