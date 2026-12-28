"use client";

import { useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { SimulationAccounts } from "@/features/agreements-planner/components/simulation-accounts";
import { SimulationSkeleton } from "@/features/agreements-planner/components/simulation-skeleton";
import { SimulationStepList } from "@/features/agreements-planner/components/simulation-step-list";
import { SimulationTotal } from "@/features/agreements-planner/components/simulation-total";
import { SimulationWallets } from "@/features/agreements-planner/components/simulation-wallets";
import { cn } from "@/lib/utils";
import type { SimulationSlice } from "./types";

/**
 * Simulação na lateral, no lugar dos totais: faixas de ponta a ponta, como o cartão de recorrências.
 * Os ciclos ficam por último, porque a seleção já aparece na tabela e a lista pode ser longa.
 */
export function SimulationDesktop({ simulation }: { simulation: SimulationSlice }) {
    const [isComparing, setIsComparing] = useState(false);
    const { data, error, isLoading, hasChosen, selection, onExit, onClear, onRetry } = simulation;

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

                    <div>
                        <SimulationWallets simulation={data} isComparing={isComparing} onCompareChange={setIsComparing} />
                    </div>

                    {data.accounts.length > 0 && (
                        <Collapsible>
                            <CollapsibleTrigger className="group flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 text-left outline-none hover:bg-muted/30 focus-visible:bg-muted/50">
                                <span className="flex-1 text-[12.5px] font-medium">Por conta e categoria</span>
                                <ChevronDown
                                    aria-hidden
                                    className="size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180"
                                />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="border-t border-border">
                                <SimulationAccounts accounts={data.accounts} steps={data.steps} />
                            </CollapsibleContent>
                        </Collapsible>
                    )}

                    {data.steps.length > 0 && (
                        <section aria-label="Ciclos selecionados">
                            <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 py-1 pr-1.5 pl-3">
                                <h3 className="text-xs text-muted-foreground">
                                    {data.steps.length}{" "}
                                    {data.steps.length === 1 ? "ciclo selecionado" : "ciclos selecionados"}
                                </h3>
                                <Button type="button" variant="ghost" size="sm" onClick={onClear} className="text-xs">
                                    Limpar
                                </Button>
                            </div>
                            <SimulationStepList
                                steps={data.steps}
                                showWallets={isComparing}
                                onRemove={(item) => selection.onChange([item], false)}
                            />
                        </section>
                    )}
                </div>
            )}
        </section>
    );
}
