import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import {
    plannerCycleRefKey,
    toPlannerCycleRef,
} from "@/features/agreements-planner/schemas/planner-simulation.schema";
import type { PlannerSimulation, PlannerSimulationAccount } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Sem lançamento no ciclo, o valor é só o previsto. */
const FORECAST_STATUSES: readonly CycleStatus[] = ["PROJECTED", "OPEN", "UNRECORDED"];

const kindLabel = ({ type, direction }: PlannerSimulationAccount) =>
    type === "CREDIT" ? "Cartão, a dívida diminui" : direction === "CREDIT" ? "Receita" : "Gasto";

function forecastLabel(forecast: number, total: number): string {
    if (forecast === 0) return "já lançado";
    return forecast === total ? "previsto" : `${forecast} de ${total} previstos`;
}

const triggerClassName =
    "group flex w-full cursor-pointer items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
const chevronClassName =
    "size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180";

/** Quanto os escolhidos mudam em cada categoria ou cartão, com o que já foi lançado e o que é previsto. */
export function SimulationAccounts({ accounts, steps }: Pick<PlannerSimulation, "accounts" | "steps">) {
    const stepByKey = new Map(
        steps.flatMap((step) => {
            const ref = toPlannerCycleRef(step.cycle);
            return ref ? [[plannerCycleRefKey(ref), step] as const] : [];
        }),
    );

    return (
        <Collapsible>
            <CollapsibleTrigger className={cn(triggerClassName, "min-h-10")}>
                <span className="flex-1 text-sm font-medium">Por conta e categoria</span>
                <ChevronDown aria-hidden className={chevronClassName} />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <div className="flex flex-col divide-y divide-border">
                    {accounts.map((account) => {
                        // Na fatura, o que se move é o pagamento, que ainda não existe.
                        const entries = account.cycles.flatMap((ref) => {
                            const key = plannerCycleRefKey(ref);
                            const step = stepByKey.get(key);
                            if (!step) return [];
                            const isForecast =
                                account.type === "CREDIT" || FORECAST_STATUSES.includes(step.cycle.status);
                            return [{ key, step, isForecast }];
                        });
                        const forecast = entries.filter(({ isForecast }) => isForecast).length;

                        return (
                            <Collapsible key={`${account.type}:${account.target?.id}:${account.direction}`} className="py-2">
                                <CollapsibleTrigger className={triggerClassName}>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-xs font-medium">
                                            {account.target?.name ?? "Sem categoria"}
                                        </span>
                                        <span className="block text-[11px] text-muted-foreground">
                                            {kindLabel(account)} • {forecastLabel(forecast, entries.length)}
                                        </span>
                                    </span>
                                    <span className="font-mono text-xs tabular-nums">{formatMoney(account.amount)}</span>
                                    <ChevronDown aria-hidden className={chevronClassName} />
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <ul className="mt-2 flex flex-col gap-1.5 border-l border-border pl-3">
                                        {entries.map(({ key, step: { cycle, amount }, isForecast }) => (
                                            <li key={key} className="flex items-start justify-between gap-2 text-[11px]">
                                                <span className="min-w-0">
                                                    <span
                                                        className={cn("block truncate", isForecast && "italic")}
                                                        title={cycle.title}
                                                    >
                                                        {cycle.title}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {isForecast ? "Previsto" : "Lançado"}
                                                        {cycle.dueDate && ` • ${formatCivilDate(cycle.dueDate)}`}
                                                    </span>
                                                </span>
                                                <span className="shrink-0 font-mono tabular-nums">{formatMoney(amount)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CollapsibleContent>
                            </Collapsible>
                        );
                    })}
                </div>
            </CollapsibleContent>
        </Collapsible>
    );
}
