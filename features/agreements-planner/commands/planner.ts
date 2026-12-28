import { Calculator, Repeat } from "lucide-react";
import type { PlannerCommand } from "./types";

/** Gaveta "Ações" do mobile. No desktop, as duas ficam na lateral. */
export const PLANNER_COMMANDS: PlannerCommand[] = [
    {
        id: "simulate",
        label: "Simular pagamentos e recebimentos",
        icon: Calculator,
        hidden: ({ isSimulating }) => isSimulating,
        onClick: ({ onSimulate }) => onSimulate(),
    },
    {
        id: "planner-recurrences",
        label: "Recorrências na projeção",
        icon: Repeat,
        onClick: ({ onOpenRecurrences }) => onOpenRecurrences(),
    },
];
