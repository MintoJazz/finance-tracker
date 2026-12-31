"use client";

import { useState, type ReactNode } from "react";
import { SideDrawer } from "@/components/side-drawer";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationRowDrawersProvider, type SimulationRowDrawers } from "@/features/agreements-planner/components/simulation-row-drawers";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { SimulationTotal } from "@/features/agreements-planner/components/simulation-total";
import { SimulationUnlisted } from "@/features/agreements-planner/components/simulation-unlisted";
import { BalancesSwitch } from "@/features/agreements-planner/components/simulation-wallets";
import { cn } from "@/lib/utils";
import { countSelected, formatSelectedCount, type SimulationSlice } from "./types";

interface Props {
    simulation: SimulationSlice;
    /** O ciclo está na tabela ao lado; o de outro período ou escondido pelo filtro, não. */
    isListed: (cycle: CycleListItem) => boolean;
    isOpen: boolean;
    /** Esconde o drawer; os ciclos continuam marcados. */
    onClose: () => void;
    /** Extrato aberto por uma das linhas, na frente deste. */
    rowDrawers: SimulationRowDrawers;
    /** Outro drawer aberto na frente deste. */
    children?: ReactNode;
}

/**
 * Drawer da simulação, aberto enquanto há ciclos marcados. Eles já aparecem na tabela ao lado,
 * então aqui há só a contagem, no rodapé, que avisa dos que não estão nela.
 */
export function SimulationDesktop({ simulation: current, isListed, isOpen, onClose, rowDrawers, children }: Props) {
    const [showBalances, setShowBalances] = useState(false);
    // Encerrada a simulação, o último resultado fica até o drawer terminar de fechar, para não piscar vazio.
    const [last, setLast] = useState(current);
    if (current.isActive && current !== last) setLast(current);
    const simulation = current.isActive ? current : last;

    const { data, error, isLoading, selection, onClear, onRetry } = simulation;
    const unlisted = data?.steps.filter(({ cycle }) => !isListed(cycle)) ?? [];

    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Simulação"
            description="Efeito dos ciclos marcados nas suas contas de hoje. Nada é gravado."
            flush
            footer={
                <>
                    <p>
                        {formatSelectedCount(countSelected(simulation))}
                        {unlisted.length > 0 && <span className="block">{unlisted.length} fora desta lista</span>}
                    </p>
                    <Button type="button" variant="ghost" size="sm" onClick={onClear} className="-mr-2.5">
                        Limpar
                    </Button>
                </>
            }
        >
            {error ? (
                <CardContent>
                    <SectionError message={error} onRetry={onRetry} />
                </CardContent>
            ) : !data ? (
                <CardContent>
                    <SimulationSkeleton />
                </CardContent>
            ) : (
                <div
                    aria-busy={isLoading}
                    className={cn("divide-y divide-border transition-opacity", isLoading && "opacity-60")}
                >
                    <CardContent>
                        <SimulationTotal toPay={data.toPay} toReceive={data.toReceive} />
                    </CardContent>
                    <BalancesSwitch showBalances={showBalances} onShowBalancesChange={setShowBalances} />
                    <SimulationRowDrawersProvider value={rowDrawers}>
                        <SimulationAccounts simulation={data} showBalances={showBalances} layout="sidebar" />
                        <SimulationUnlisted steps={unlisted} onRemove={(item) => selection.onChange([item], false)} />
                    </SimulationRowDrawersProvider>
                </div>
            )}
            {children}
        </SideDrawer>
    );
}
