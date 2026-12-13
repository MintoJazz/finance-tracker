"use client";

import React from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group";
import { cn } from "@/lib/utils";
import { DateRangePopover } from "./date-range-popover";
import type { HorizonNavigatorProps } from "./types";

/** Navegador do bloco de tempo exibido por uma lista de ciclos (DIR-ARQ-001). */
export function HorizonNavigatorDesktop({
    horizon,
    onPrev,
    onNext,
    isLoading = false,
    period,
    className,
}: HorizonNavigatorProps) {
    const { canPrev, canNext, hasPagination = true } = horizon;

    return (
        <ButtonGroup className={cn("w-full shadow-2xs", className)}>
            {hasPagination && (
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={!canPrev || isLoading}
                    onClick={onPrev}
                    aria-label="Horizonte anterior"
                    className="size-9 shrink-0 text-muted-foreground hover:text-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronLeft className="size-4" />
                </Button>
            )}

            {period ? (
                <DateRangePopover
                    horizon={horizon}
                    period={period}
                    isLoading={isLoading}
                    className="h-9"
                />
            ) : (
                <ButtonGroupText
                    aria-live="polite"
                    className="flex-1 min-w-0 justify-center bg-background px-3 h-9 gap-1.5 font-semibold text-sm"
                >
                    {isLoading ? (
                        <span className="h-4 w-32 rounded bg-muted/60 animate-pulse" />
                    ) : (
                        <>
                            <CalendarIcon className="size-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate">{horizon.label}</span>
                        </>
                    )}
                </ButtonGroupText>
            )}

            {hasPagination && (
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={!canNext || isLoading}
                    onClick={onNext}
                    aria-label="Próximo horizonte"
                    className="size-9 shrink-0 text-muted-foreground hover:text-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronRight className="size-4" />
                </Button>
            )}
        </ButtonGroup>
    );
}
