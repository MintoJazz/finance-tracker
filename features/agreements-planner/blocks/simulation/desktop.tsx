"use client";

import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { PanelSection } from "@/features/agreements-planner/components/panel-section";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { SimulationTotal } from "@/features/agreements-planner/components/simulation-total";
import { SimulationUnlisted } from "@/features/agreements-planner/components/simulation-unlisted";
import { BalancesSwitch, SimulationWalletsRow } from "@/features/agreements-planner/components/simulation-wallets";
import { cn } from "@/lib/utils";
import { countSelected, formatSelectedCount, type SimulationSlice } from "./types";

interface Props {
    simulation: SimulationSlice;
    /** O ciclo está na tabela ao lado; o de outro período ou escondido pelo filtro, não. */
    isListed: (cycle: CycleListItem) => boolean;
    showBalances: boolean;
    onShowBalancesChange: (showBalances: boolean) => void;
}

/**
 * Simulação na aba "Resumo", no lugar dos totais. Os ciclos escolhidos já aparecem marcados na tabela,
 * então aqui há só a contagem, no rodapé, que avisa dos que não estão nela.
 */
export function SimulationDesktop({ simulation, isListed, showBalances, onShowBalancesChange }: Props) {
    const { data, error, isLoading, selection, onClear, onRetry } = simulation;
    const unlisted = data?.steps.filter(({ cycle }) => !isListed(cycle)) ?? [];

    return (
        <PanelSection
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
                        <SimulationTotal toPay={data.toPay} toReceive={data.toReceive} note="Nada é gravado" />
                    </CardContent>
                    <BalancesSwitch showBalances={showBalances} onShowBalancesChange={onShowBalancesChange} />
                    {showBalances && (
                        <div>
                            <SimulationWalletsRow simulation={data} />
                        </div>
                    )}
                    {data.balances.length + data.categories.length > 0 && (
                        <div>
                            <SimulationAccounts
                                layout="sidebar"
                                balances={data.balances}
                                categories={data.categories}
                                steps={data.steps}
                                showBalances={showBalances}
                            />
                        </div>
                    )}
                    <SimulationUnlisted steps={unlisted} onRemove={(item) => selection.onChange([item], false)} />
                </div>
            )}
        </PanelSection>
    );
}
