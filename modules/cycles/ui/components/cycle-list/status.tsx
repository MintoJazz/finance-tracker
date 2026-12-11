import React from "react";
import { cn } from "@/lib/utils";
import type { CycleStatus } from "@/modules/cycles/models/cycle-primitives.schema";
import { CYCLE_STATUS_THEME, STATUS_TEXT_CLASSES } from "../../themes/cycle-status";

/** Situação do ciclo em linha: ícone + texto no tom da situação. */
export function CycleStatusText({ status, className }: { status: CycleStatus; className?: string }) {
    const theme = CYCLE_STATUS_THEME[status];
    const Icon = theme.icon;
    return (
        <span className={cn("inline-flex items-center gap-1 min-w-0", STATUS_TEXT_CLASSES[theme.tone], className)}>
            <Icon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{theme.label}</span>
        </span>
    );
}
