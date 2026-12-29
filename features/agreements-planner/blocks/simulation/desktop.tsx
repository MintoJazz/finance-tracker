"use client";

import { useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { SimulationTotal } from "@/features/agreements-planner/components/simulation-total";
import { SimulationWallets } from "@/features/agreements-planner/components/simulation-wallets";
import { cn } from "@/lib/utils";
import type { SimulationSlice } from "./types";

interface Props {
    simulation: SimulationSlice;
    /** O ciclo está na tabela ao lado; o de outro período ou escondido pelo filtro, não. */
    isListed: (cycle: CycleListItem) => boolean;
}

/**
 * Simulação na lateral, no lugar dos totais: faixas de ponta a ponta, como o cartão de recorrências.
 * Os ciclos escolhidos já aparecem marcados na tabela, então aqui há só a contagem, que avisa dos que não estão nela.
 */
export function SimulationDesktop({ simulation, isListed }: Props) {
    const [showBalances, setShowBalances] = useState(false);
    const { data, error, isLoading, hasChosen, onExit, onClear, onRetry } = simulation;
    const count = data?.steps.length ?? 0;
    const unlistedCount = data?.steps.filter(({ cycle }) => !isListed(cycle)).length ?? 0;

    return (
        <section aria-label="Simulação">
            <header className="flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-1.5">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={onExit}
                    aria-label="Sair da simulação"
                    className="-ml-1.5"
                >
                    <ArrowLeft className="size-4" />
                </Button>
                <h2 className="flex-1 text-sm font-medium">Simulação</h2>
                <span className="text-xs text-muted-foreground">Nada é gravado</span>
            </header>

            {error ? (
                <div className="p-3">
                    <SectionError message={error} onRetry={onRetry} />
                </div>
            ) : !data ? (
                <div className="p-3">
                    <SimulationSkeleton />
                </div>
            ) : (
                <div
                    aria-busy={isLoading}
                    className={cn("divide-y divide-border transition-opacity", isLoading && "opacity-60")}
                >
                    <div className="flex flex-col gap-3 p-3">
                        <SimulationTotal toPay={data.toPay} toReceive={data.toReceive} />
                        {!hasChosen && (
                            <p className="text-xs text-muted-foreground">Clique nos ciclos da lista para somar.</p>
                        )}
                    </div>

                    {count > 0 && (
                        <div className="flex min-h-11 items-center justify-between gap-2 pr-1.5 pl-3">
                            <p className="text-xs text-muted-foreground">
                                {count} {count === 1 ? "ciclo selecionado" : "ciclos selecionados"}
                                {unlistedCount > 0 && <span className="block">{unlistedCount} fora desta lista</span>}
                            </p>
                            <Button type="button" variant="ghost" size="sm" onClick={onClear} className="text-xs">
                                Limpar
                            </Button>
                        </div>
                    )}

                    <div>
                        <SimulationWallets simulation={data} showBalances={showBalances} onShowBalancesChange={setShowBalances} />
                    </div>

                    {data.balances.length + data.categories.length > 0 && (
                        <Collapsible>
                            <CollapsibleTrigger className="group flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 text-left outline-none hover:bg-muted/30 focus-visible:bg-muted/50">
                                <span className="flex-1 text-[12.5px] font-medium">Por conta e categoria</span>
                                <ChevronDown
                                    aria-hidden
                                    className="size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
                                />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="border-t border-border">
                                <SimulationAccounts
                                    layout="sidebar"
                                    balances={data.balances}
                                    categories={data.categories}
                                    steps={data.steps}
                                    showBalances={showBalances}
                                />
                            </CollapsibleContent>
                        </Collapsible>
                    )}
                </div>
            )}
        </section>
    );
}
