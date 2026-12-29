import { X } from "lucide-react";
import { AmountSpan } from "@/components/amount-span";
import { EntityDrawer } from "@/components/entity-drawer";
import { Button } from "@/components/ui/button";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleAvatar } from "@/domain/cycles/ui/components/cycle-list/item";
import { counterpartyLabel } from "@/features/agreements-planner/components/counterparty-labels";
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
        <EntityDrawer.Section
            label={`${steps.length} ${steps.length === 1 ? "ciclo selecionado" : "ciclos selecionados"}`}
            action={
                <button
                    type="button"
                    onClick={onClear}
                    className="relative cursor-pointer rounded-sm text-[11px] font-medium text-foreground outline-none after:absolute after:-inset-x-3 after:-inset-y-2.5 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                    Limpar
                </button>
            }
        >
            <ul>
                {steps.map(({ cycle, amount, walletsAfter }) => {
                    const ref = toPlannerCycleRef(cycle);
                    const isCredit = cycle.direction === "CREDIT";
                    return (
                        <li key={ref ? plannerCycleRefKey(ref) : cycle.from} className="flex min-h-11 items-center gap-2.5 border-b border-border py-2 pr-1.5 pl-3 last:border-b-0">
                            <CycleAvatar item={cycle} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[12.5px] font-medium" title={cycle.title}>
                                    {cycle.title}
                                </p>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                    {cycle.dueDate ? formatCivilDate(cycle.dueDate) : "Sem vencimento"}
                                    {cycle.counterparty && ` • ${counterpartyLabel(cycle.counterparty, cycle.direction)}`}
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
                                className="text-muted-foreground max-md:size-9"
                            >
                                <X className="size-3.5" />
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </EntityDrawer.Section>
    );
}
