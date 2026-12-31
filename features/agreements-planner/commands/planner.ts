import { Calculator, Repeat } from "lucide-react";
import type { PlannerCommand, PlannerDesktopCommand } from "./types";

/** Gaveta "Ações" do mobile. */
export const PLANNER_COMMANDS: PlannerCommand[] = [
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
