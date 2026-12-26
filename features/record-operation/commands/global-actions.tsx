import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { operationHref } from "@/domain/operations/ui/href";
import type { ResolvedAction } from "@/types/actions.types";

/** Ações de operação presentes em todas as páginas privadas (Receber/Pagar). */
export const OPERATION_GLOBAL_ACTIONS: ResolvedAction[] = [
    {
        id: "receive",
        tone: "positive",
        featured: true,
        label: "Receber",
        icon: <ArrowDownLeft className="size-4 text-emerald-600 dark:text-emerald-400" />,
        href: operationHref({ nature: "RECEIVE" }),
    },
    {
        id: "pay",
        tone: "negative",
        featured: true,
        label: "Pagar",
        icon: <ArrowUpRight className="size-4 text-destructive" />,
        href: operationHref({ nature: "PAY" }),
    },
];
