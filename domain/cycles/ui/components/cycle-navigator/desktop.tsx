"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group";
import { cn } from "@/lib/utils";
import { CycleNavigatorProps } from "./types";
import { STATUS_BADGE_CLASSES } from "../../themes/cycle-status";

/** Navegador entre ciclos, no mesmo desenho do de período (`HorizonNavigatorDesktop`). */
export function CycleNavigatorDesktop({
    title,
    status,
    canPrev,
    canNext,
    onPrev,
    onNext,
    isLoading = false,
    className,
}: CycleNavigatorProps) {
    const badgeClass = STATUS_BADGE_CLASSES[status.tone] ?? STATUS_BADGE_CLASSES.neutral;

    return (
        <ButtonGroup className={cn("w-full shadow-2xs", className)}>
            <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!canPrev || isLoading}
                onClick={onPrev}
                aria-label="Ciclo anterior"
                className="size-9 shrink-0 text-muted-foreground hover:text-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ChevronLeft className="size-4" />
            </Button>

            <ButtonGroupText aria-live="polite" className="h-9 min-w-0 flex-1 justify-center gap-2 bg-background px-3">
                {isLoading ? (
                    <>
                        <div className="h-4 w-48 rounded bg-muted/60 animate-pulse" />
                        <div className="h-5 w-24 rounded-full bg-muted/60 animate-pulse shrink-0" />
                    </>
                ) : (
                    <>
                        <span className="truncate text-sm font-semibold">
                            {title}
                        </span>
                        <span
                            className={cn(
                                "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                                badgeClass
                            )}
                        >
                            {status.label}
                        </span>
                    </>
                )}
            </ButtonGroupText>

            <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!canNext || isLoading}
                onClick={onNext}
                aria-label="Próximo ciclo"
                className="size-9 shrink-0 text-muted-foreground hover:text-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ChevronRight className="size-4" />
            </Button>
        </ButtonGroup>
    );
}

