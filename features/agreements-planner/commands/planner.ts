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
        label: "Ver simulação",
        icon: Calculator,
        hidden: ({ isSimulationHidden }) => !isSimulationHidden,
        onClick: ({ onShowSimulation }) => onShowSimulation(),
    },
    {
        id: "planner-recurrences",
        label: "Recorrências",
        icon: Repeat,
        onClick: ({ onOpenRecurrences }) => onOpenRecurrences(),
    },
];
