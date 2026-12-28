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
}

/** Ciclos escolhidos na lateral do desktop: a linha da lista de recorrências, com o valor sob o nome. */
export function SimulationStepList({ steps, showWallets, onRemove }: Props) {
    return (
        <ul className="flex flex-col divide-y divide-border">
            {steps.map(({ cycle, amount, walletsAfter }) => {
                const ref = toPlannerCycleRef(cycle);
                const isCredit = cycle.direction === "CREDIT";
                return (
                    <li
                        key={ref ? plannerCycleRefKey(ref) : cycle.from}
                        className="flex items-center gap-3 py-2 pr-2 pl-3"
                    >
                        <CycleAvatar item={cycle} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium" title={cycle.title}>
                                {cycle.title}
                            </p>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <AmountSpan amount={amount} isPositive={isCredit} isNegative={!isCredit} />
                                <span className="truncate tabular-nums">
                                    • {cycle.dueDate ? formatCivilDate(cycle.dueDate) : "Sem vencimento"}
                                </span>
                            </div>
                            {showWallets && (
                                <p
                                    className={cn(
                                        "text-xs tabular-nums",
                                        walletsAfter < 0 ? "text-destructive" : "text-muted-foreground",
                                    )}
                                >
                                    Sobra {formatMoney(walletsAfter)}
                                </p>
                            )}
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onRemove(cycle)}
                            aria-label={`Tirar ${cycle.title} da simulação`}
                            className="text-muted-foreground"
                        >
                            <X className="size-3.5" />
                        </Button>
                    </li>
                );
            })}
        </ul>
    );
}
