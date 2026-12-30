import { ChevronDown, X } from "lucide-react";
import { AmountSpan } from "@/components/amount-span";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ItemActions, ItemContent, ItemDescription } from "@/components/ui/item";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { counterpartyLabel } from "@/features/agreements-planner/components/counterparty-labels";
import { plannerCycleKey } from "@/features/agreements-planner/schemas/planner-simulation.schema";
import type { PlannerSimulationStep } from "@/features/agreements-planner/types";
import { formatCivilDate } from "@/lib/formatters";
import { FlushItem, FlushItemTitle } from "./flush-item";

interface Props {
    /** Só os escolhidos que não estão na lista da tela: de outro período ou escondidos pelo filtro. */
    steps: PlannerSimulationStep[];
    onRemove: (item: CycleListItem) => void;
}

/** Linha fechada com os escolhidos que a lista não mostra: só aqui eles podem ser tirados um a um. */
export function SimulationUnlisted({ steps, onRemove }: Props) {
    if (steps.length === 0) return null;

    return (
        <Collapsible>
            <FlushItem render={<CollapsibleTrigger />} className="min-h-11 text-left hover:bg-muted/50">
                <ItemContent>
                    <FlushItemTitle className="max-md:text-[12.5px]">{steps.length} fora desta lista</FlushItemTitle>
                </ItemContent>
                <ItemActions>
                    <ChevronDown
                        aria-hidden
                        className="size-4 text-muted-foreground transition-transform group-data-panel-open/item:rotate-180"
                    />
                </ItemActions>
            </FlushItem>
            <CollapsibleContent className="border-t border-border bg-muted/50">
                <ul className="divide-y divide-border">
                    {steps.map(({ cycle, amount }) => {
                        const isCredit = cycle.direction === "CREDIT";
                        return (
                            <li key={plannerCycleKey(cycle)}>
                                <FlushItem>
                                    <ItemContent className="min-w-0">
                                        <FlushItemTitle className="text-xs font-normal" title={cycle.title}>
                                            {cycle.title}
                                        </FlushItemTitle>
                                        <ItemDescription className="line-clamp-1 tabular-nums">
                                            {cycle.dueDate ? formatCivilDate(cycle.dueDate) : "Sem vencimento"}
                                            {cycle.counterparty && ` • ${counterpartyLabel(cycle.counterparty, cycle.direction)}`}
                                        </ItemDescription>
                                    </ItemContent>
                                    <AmountSpan
                                        amount={isCredit || amount === 0 ? amount : -amount}
                                        isPositive={isCredit}
                                        isNegative={!isCredit}
                                        className="shrink-0 text-xs"
                                    />
                                    {/* Margens negativas: o X fica embaixo da seta, e o valor, na coluna dos outros. */}
                                    <ItemActions className="-mx-2.5 md:-mx-1.5">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() => onRemove(cycle)}
                                            aria-label={`Tirar ${cycle.title} da simulação`}
                                            className="text-muted-foreground max-md:size-9"
                                        >
                                            <X />
                                        </Button>
                                    </ItemActions>
                                </FlushItem>
                            </li>
                        );
                    })}
                </ul>
            </CollapsibleContent>
        </Collapsible>
    );
}
