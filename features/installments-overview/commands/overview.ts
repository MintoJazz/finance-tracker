import { Plus } from "lucide-react";
import type { InstallmentOverviewAction } from "./types";

export const INSTALLMENT_OVERVIEW_ACTIONS: InstallmentOverviewAction[] = [
    {
        id: "installments-new",
        label: "Novo parcelamento",
        icon: Plus,
        onClick: (ctx) => ctx.onCreate(),
    },
];
