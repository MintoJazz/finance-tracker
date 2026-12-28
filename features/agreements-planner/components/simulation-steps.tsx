import { X } from "lucide-react";
import { AmountSpan } from "@/components/amount-span";
import { Button } from "@/components/ui/button";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleAvatar } from "@/domain/cycles/ui/components/cycle-list/item";
import {
    plannerCycleRefKey,
    toPlannerCycleRef,
} from "@/features/agreements-planner/schemas/planner-simulation.schema";
import type { PlannerSimulationStep } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
    steps: PlannerSimulationStep[];
    /** Mostra quanto sobra nas carteiras depois de cada ciclo. */
    showWallets: boolean;
    onRemove: (item: CycleListItem) => void;
    onClear: () => void;
}

/** Os ciclos escolhidos, na ordem do vencimento, inclusive os de outros períodos. */
export function SimulationSteps({ steps, showWallets, onRemove, onClear }: Props) {
    return (
        <section aria-label="Ciclos selecionados">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium">
                    {steps.length} {steps.length === 1 ? "ciclo selecionado" : "ciclos selecionados"}
                </h3>
                <Button type="button" variant="ghost" size="sm" onClick={onClear} className="-mr-2 text-xs text-muted-foreground">
                    Limpar
                </Button>
            </div>
            <ul className="flex flex-col">
                {steps.map(({ cycle, amount, walletsAfter }) => {
                    const ref = toPlannerCycleRef(cycle);
                    const isCredit = cycle.direction === "CREDIT";
                    return (
                        <li key={ref ? plannerCycleRefKey(ref) : cycle.from} className="flex items-center gap-2.5 py-1.5">
                            <CycleAvatar item={cycle} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-medium" title={cycle.title}>
                                    {cycle.title}
                                </p>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                    {cycle.dueDate ? formatCivilDate(cycle.dueDate) : "Sem vencimento"}
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <AmountSpan
                                    amount={isCredit || amount === 0 ? amount : -amount}
                                    isPositive={isCredit}
                                    isNegative={!isCredit}
                                    className="text-xs"
                                />
                                {showWallets && (
                                    <p
                                        className={cn(
                                            "text-[11px] tabular-nums",
                                            walletsAfter < 0 ? "text-destructive" : "text-muted-foreground",
                                        )}
                                    >
                                        sobra {formatMoney(walletsAfter)}
                                    </p>
                                )}
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => onRemove(cycle)}
                                aria-label={`Tirar ${cycle.title} da simulação`}
                                className="-mr-1.5 text-muted-foreground max-md:size-9"
                            >
                                <X className="size-3.5" />
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
