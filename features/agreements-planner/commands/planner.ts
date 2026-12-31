import { CalendarClock, Repeat } from "lucide-react";
import { operationHref } from "@/domain/operations/ui/href";
import type { Action } from "@/types/actions.types";
import type { PlannerCommand } from "./types";

/** Abre a operação com a opção ligada; pagar ou receber é a primeira pergunta dela. */
const NEW_ONE_TIME = {
    id: "planner-new-one-time",
    label: "Novo acordo pontual",
    icon: CalendarClock,
    href: operationHref({ intent: { key: "CREATE_ONE_TIME", slice: {} } }),
} satisfies Action;

/** Ações globais do desktop, onde as recorrências ficam no painel. */
export const PLANNER_DESKTOP_COMMANDS: Action[] = [NEW_ONE_TIME];

/** Gaveta "Ações" do mobile. */
export const PLANNER_COMMANDS: PlannerCommand[] = [
    NEW_ONE_TIME,
    {
        id: "planner-recurrences",
        label: "Recorrências na projeção",
        icon: Repeat,
        onClick: ({ onOpenRecurrences }) => onOpenRecurrences(),
    },
];

/** Botões do cabeçalho no desktop. */
export const PLANNER_DESKTOP_COMMANDS: PlannerDesktopCommand[] = [
    {
        id: "planner-simulation",
        label: "Simulação",
        icon: Calculator,
        hidden: ({ simulatedCount }) => simulatedCount === 0,
        count: ({ simulatedCount }) => simulatedCount,
        active: ({ frontDrawer }) => frontDrawer === "simulation",
        onClick: ({ onShowSimulation }) => onShowSimulation(),
    },
    {
        id: "planner-recurrences",
        label: "Recorrências",
        icon: Repeat,
        active: ({ frontDrawer }) => frontDrawer === "recurrences",
        onClick: ({ onOpenRecurrences }) => onOpenRecurrences(),
    },
];
