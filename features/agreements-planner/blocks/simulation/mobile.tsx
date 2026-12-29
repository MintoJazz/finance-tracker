"use client";

import { useState } from "react";
import { Calculator, ChevronRight } from "lucide-react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { formatDifference, SimulationTotal } from "@/features/agreements-planner/components/simulation-total";
import { cn } from "@/lib/utils";
import { SimulationSections } from "./sections";
import { SIMULATION_EMPTY_MOBILE, type SimulationSlice } from "./types";

const differenceTone = (value: number): DrawerHeaderValueTone =>
    value > 0 ? "success" : value < 0 ? "danger" : "neutral";

/** Diferença no lugar do resumo do período; o restante abre em "Detalhes". */
export function SimulationMobile({ simulation }: { simulation: SimulationSlice }) {
    const [showBalances, setShowBalances] = useState(false);
    const { data, error, isLoading, hasChosen, onExit, onRetry } = simulation;
    const difference = data && data.toReceive - data.toPay;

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
            {!hasChosen && <p className="text-xs text-muted-foreground">{SIMULATION_EMPTY_MOBILE}</p>}

            <div className="flex gap-2">
                <Button type="button" variant="outline" size="lg" onClick={onExit} className="flex-1">
                    Sair
                </Button>
                <EntityDrawer
                    trigger={
                        <Button type="button" variant="outline" size="lg" className="flex-1">
                            Detalhes
                            <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
                        </Button>
                    }
                >
                    <DrawerHeader>
                        <DrawerHeader.Leading>
                            <span className="flex size-12 items-center justify-center rounded-xl bg-muted">
                                <Calculator aria-hidden className="size-6 text-muted-foreground" />
                            </span>
                        </DrawerHeader.Leading>
                        <DrawerHeader.Title>Simulação</DrawerHeader.Title>
                        {difference !== null && (
                            <DrawerHeader.Value tone={differenceTone(difference)}>
                                {formatDifference(difference)}
                            </DrawerHeader.Value>
                        )}
                        <DrawerHeader.Meta>
                            {difference !== null && <DrawerHeader.Context>Diferença</DrawerHeader.Context>}
                            <DrawerHeader.Badge>
                                <StatusPill tone="neutral">Nada é gravado</StatusPill>
                            </DrawerHeader.Badge>
                        </DrawerHeader.Meta>
                    </DrawerHeader>
                    <SimulationSections
                        simulation={simulation}
                        showBalances={showBalances}
                        onShowBalancesChange={setShowBalances}
                    />
                </EntityDrawer>
            </div>
        </section>
    );
}
