"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationTotal } from "@/features/agreements-planner/components/simulation-total";
import { cn } from "@/lib/utils";
import { SimulationContent, SimulationSkeleton } from "./content";
import type { SimulationSlice } from "./types";

const EMPTY_HINT = "Toque nos ciclos para somar. Nada é gravado.";

/** Diferença no lugar do resumo do período; o restante abre em "Detalhes". */
export function SimulationMobile({ simulation }: { simulation: SimulationSlice }) {
    const [isComparing, setIsComparing] = useState(false);
    const { data, error, isLoading, hasChosen, onExit, onRetry } = simulation;

    return (
        <section aria-label="Simulação" className="flex flex-col gap-3 px-4 py-4">
            {error ? (
                <SectionError message={error} onRetry={onRetry} />
            ) : data ? (
                <SimulationTotal
                    toPay={data.toPay}
                    toReceive={data.toReceive}
                    className={cn("transition-opacity", isLoading && "opacity-60")}
                />
            ) : (
                <SimulationSkeleton />
            )}
            {!hasChosen && <p className="text-xs text-muted-foreground">{EMPTY_HINT}</p>}

            <div className="flex gap-2">
                <Button type="button" variant="outline" size="lg" onClick={onExit} className="flex-1">
                    Sair
                </Button>
                <Drawer showSwipeHandle>
                    <DrawerTrigger render={<Button type="button" variant="outline" size="lg" className="flex-1" />}>
                        Detalhes
                        <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
                    </DrawerTrigger>
                    <DrawerContent>
                        <DrawerHeader>
                            <DrawerTitle>Simulação</DrawerTitle>
                            <DrawerDescription>Nada é gravado.</DrawerDescription>
                        </DrawerHeader>
                        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                            <SimulationContent
                                simulation={simulation}
                                isComparing={isComparing}
                                onCompareChange={setIsComparing}
                                emptyHint={EMPTY_HINT}
                            />
                        </div>
                    </DrawerContent>
                </Drawer>
            </div>
        </section>
    );
}
