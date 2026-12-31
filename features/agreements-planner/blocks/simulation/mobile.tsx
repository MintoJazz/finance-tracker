"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { StatusPill } from "@/components/status-pill";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { SimulationBar } from "@/features/agreements-planner/components/simulation-bar";
import { formatDifference } from "@/features/agreements-planner/components/simulation-total";
import { SimulationSections } from "./sections";
import { countSelected, formatSelectedCount, type SimulationSlice } from "./types";

const differenceTone = (value: number): DrawerHeaderValueTone =>
    value > 0 ? "success" : value < 0 ? "danger" : "neutral";

interface Props {
    simulation: SimulationSlice;
    isListed: (cycle: CycleListItem) => boolean;
}

/** Pill com a diferença, só enquanto há ciclos escolhidos; o restante abre na gaveta. */
export function SimulationMobile({ simulation, isListed }: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const [showBalances, setShowBalances] = useState(false);
    const { isActive, data, error, isLoading, chosenCount, selection, onClear } = simulation;
    const difference = data && data.toReceive - data.toPay;

    return (
        <EntityDrawer
            open={isOpen}
            onOpenChange={setIsOpen}
            trigger={
                isActive ? (
                    <SimulationBar
                        countLabel={formatSelectedCount(countSelected(simulation))}
                        difference={difference}
                        hasError={error !== null}
                        isLoading={isLoading}
                        onClear={onClear}
                    />
                ) : null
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
                    <DrawerHeader.Value tone={differenceTone(difference)}>{formatDifference(difference)}</DrawerHeader.Value>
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
                isListed={isListed}
                showBalances={showBalances}
                onShowBalancesChange={setShowBalances}
                onRemove={(item) => {
                    // Tirar o último encerra a simulação, e a gaveta não teria o que mostrar.
                    if (chosenCount === 1) setIsOpen(false);
                    selection.onChange([item], false);
                }}
                onClear={() => {
                    setIsOpen(false);
                    onClear();
                }}
            />
        </EntityDrawer>
    );
}
