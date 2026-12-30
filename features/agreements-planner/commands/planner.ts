import { Repeat } from "lucide-react";
import type { PlannerCommand } from "./types";

/** Gaveta "Ações" do mobile. No desktop, as recorrências ficam no painel. */
export const PLANNER_COMMANDS: PlannerCommand[] = [
    {
        id: "planner-recurrences",
        label: "Recorrências na projeção",
        icon: Repeat,
        onClick: ({ onOpenRecurrences }) => onOpenRecurrences(),
    },
];
