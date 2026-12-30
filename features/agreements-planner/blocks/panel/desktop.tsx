"use client";

import { useState } from "react";
import { resolveActions } from "@/components/actions/resolve";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { TOTALS_ERROR, type BoardSlice } from "@/features/agreements-planner/blocks/board/types";
import { RecurrencesDesktop } from "@/features/agreements-planner/blocks/recurrences/desktop";
import { formatEnabledCount } from "@/features/agreements-planner/blocks/recurrences/types";
import { SimulationDesktop } from "@/features/agreements-planner/blocks/simulation/desktop";
import { PLANNER_CYCLE_COMMANDS } from "@/features/agreements-planner/commands/cycle";
import { CycleDetails } from "@/features/agreements-planner/components/cycle-details";
import { PanelSection } from "@/features/agreements-planner/components/panel-section";
import { SectionError } from "@/features/agreements-planner/components/section-error";
import { Totals } from "@/features/agreements-planner/components/totals";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import type { PanelTab } from "./types";

interface Props {
    board: BoardSlice;
    tab: PanelTab;
    onTabChange: (tab: PanelTab) => void;
    /** Ciclo aberto: ocupa o painel inteiro, com as abas. */
    openItem: PlannerCycle | undefined;
    onCloseItem: () => void;
    isListed: (cycle: CycleListItem) => boolean;
}

/** Sem a margem do botão, para o rótulo, que é o título do painel, começar na mesma linha do conteúdo. */
const TRIGGER_CLASS_NAME = "flex-none border-x-0 px-0";
const CONTENT_CLASS_NAME = "flex min-h-0 flex-col";

/** Painel lateral de altura fixa: as abas são o título, o corpo rola e o rodapé não sai do lugar. */
export function PlannerPanelDesktop({ board, tab, onTabChange, openItem, onCloseItem, isListed }: Props) {
    const { totals, recurrences, simulation, commandContext } = board;
    // Aqui, e não na simulação, para continuar ligado ao trocar de aba ou abrir um ciclo.
    const [showBalances, setShowBalances] = useState(false);

    return (
        <Card className="flex h-full flex-col [--row-px:1rem]">
            {openItem ? (
                <CycleDetails
                    item={openItem}
                    actions={resolveActions(PLANNER_CYCLE_COMMANDS, { ...commandContext, item: openItem })}
                    onBack={onCloseItem}
                />
            ) : (
                <Tabs value={tab} onValueChange={onTabChange} className="min-h-0 flex-1 gap-0">
                    {/* `py-1` põe o sublinhado da aba, que fica 5px abaixo dela, em cima da borda do cabeçalho. */}
                    <CardHeader className="shrink-0 px-4 py-1">
                        <TabsList variant="line" aria-label="Painel do planner" className="gap-4 p-0">
                            <TabsTrigger value="summary" className={TRIGGER_CLASS_NAME}>
                                Resumo
                            </TabsTrigger>
                            <TabsTrigger value="recurrences" className={TRIGGER_CLASS_NAME}>
                                Recorrências
                                {recurrences.items && (
                                    <span className="text-xs font-normal text-muted-foreground">
                                        {formatEnabledCount(recurrences.items)}
                                    </span>
                                )}
                            </TabsTrigger>
                        </TabsList>
                    </CardHeader>
                    <TabsContent value="summary" className={CONTENT_CLASS_NAME}>
                        {simulation.isActive ? (
                            <SimulationDesktop
                                simulation={simulation}
                                isListed={isListed}
                                showBalances={showBalances}
                                onShowBalancesChange={setShowBalances}
                            />
                        ) : (
                            <PanelSection footer="Marque ciclos na lista para simular.">
                                {totals.data ? (
                                    <Totals totals={totals.data} />
                                ) : (
                                    <CardContent>
                                        <SectionError message={TOTALS_ERROR} onRetry={totals.onRetry} />
                                    </CardContent>
                                )}
                            </PanelSection>
                        )}
                    </TabsContent>
                    <TabsContent value="recurrences" className={CONTENT_CLASS_NAME}>
                        <RecurrencesDesktop recurrences={recurrences} />
                    </TabsContent>
                </Tabs>
            )}
        </Card>
    );
}
