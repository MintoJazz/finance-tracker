import { CheckCircle2, Eye } from "lucide-react";
import type { RecurrenceCycleAction } from "./types";

export const RECURRENCE_CYCLE_ACTIONS: RecurrenceCycleAction[] = [
    {
        id: "view",
        label: "Ver lançamentos",
        icon: Eye,
        onClick: (ctx) => ctx.onViewCycle?.(ctx.item),
        hidden: (ctx) => !ctx.onViewCycle,
    },
    {
        id: "settle",
        label: "Liquidar / Registrar pagamento",
        icon: CheckCircle2,
        onClick: (ctx) => ctx.onSettleCycle?.(ctx.item),
        hidden: (ctx) =>
            !ctx.onSettleCycle ||
            ctx.item.status === "PAID" ||
            ctx.item.status === "SETTLED" ||
            ctx.item.status === "PROJECTED",
    },
];
