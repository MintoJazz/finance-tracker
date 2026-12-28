"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import { SimulationContent } from "./content";
import type { SimulationSlice } from "./types";

/** Simulação na lateral, no lugar dos totais. */
export function SimulationDesktop({ simulation }: { simulation: SimulationSlice }) {
    const [isComparing, setIsComparing] = useState(false);
    const { data } = simulation;

    return (
        <section aria-label="Simulação" className="flex flex-col gap-4 p-4">
            <div className="flex items-center gap-2">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={simulation.onExit}
                    aria-label="Sair da simulação"
                    className="-ml-1.5"
                >
                    <ArrowLeft className="size-4" />
                </Button>
                <h2 className="flex-1 text-sm font-medium">Simular</h2>
                <span className="text-xs text-muted-foreground">Nada é gravado</span>
            </div>
            {data && (
                <div>
                    <p className="text-xs text-muted-foreground">Diferença</p>
                    <p aria-live="polite" className="truncate font-mono text-xl font-semibold tabular-nums">
                        {formatDifference(data.toReceive - data.toPay)}
                    </p>
                </div>
            )}
            <SimulationContent
                simulation={simulation}
                isComparing={isComparing}
                onCompareChange={setIsComparing}
                emptyHint="Clique nos ciclos da lista para somar."
            />
        </section>
    );
}
