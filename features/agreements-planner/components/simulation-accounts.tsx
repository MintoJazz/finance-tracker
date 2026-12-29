import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import {
    plannerCycleRefKey,
    toPlannerCycleRef,
    type PlannerCycleRef,
} from "@/features/agreements-planner/schemas/planner-simulation.schema";
import type { PlannerSimulation, PlannerSimulationStep } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Sem lançamento no ciclo, o valor é só o previsto. */
const FORECAST_STATUSES: readonly CycleStatus[] = ["PROJECTED", "OPEN", "UNRECORDED"];

function forecastLabel(forecast: number, total: number): string {
    if (forecast === 0) return "já lançado";
    return forecast === total ? "previsto" : `${forecast} de ${total} previstos`;
}

const triggerClassName =
    "group flex w-full cursor-pointer items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
const chevronClassName =
    "size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-180";

/** A dívida é negativa no contrato; o nome já diz o que ela é, então aparece sem o sinal. */
const formatDebt = (balance: number) => formatMoney(balance === 0 ? 0 : -balance);

interface Props extends Pick<PlannerSimulation, "balances" | "categories" | "steps"> {
    /** Mostra a dívida do cartão antes e depois. */
    showBalances: boolean;
}

/** Quanto os escolhidos mudam em cada cartão ou categoria, com o que já foi lançado e o que é previsto. */
export function SimulationAccounts({ balances, categories, steps, showBalances }: Props) {
    const stepByKey = new Map(
        steps.flatMap((step) => {
            const ref = toPlannerCycleRef(step.cycle);
            return ref ? [[plannerCycleRefKey(ref), step] as const] : [];
        }),
    );

    return (
        <>
            {balances.map(({ target, before, change, after, cycles }) => (
                <AccountRow
                    key={`card:${target.id}`}
                    name={target.name}
                    kind="Cartão, a dívida diminui"
                    balance={showBalances ? [`Dívida hoje ${formatDebt(before)}`, `Depois ${formatDebt(after)}`] : []}
                    amount={change}
                    cycles={cycles}
                    stepByKey={stepByKey}
                    // Na fatura, o que se move é o pagamento, que ainda não existe.
                    isForecast={() => true}
                />
            ))}
            {categories.map(({ target, direction, amount, cycles }) => (
                <AccountRow
                    key={`category:${target?.id}:${direction}`}
                    name={target?.name ?? "Sem categoria"}
                    kind={direction === "CREDIT" ? "Receita" : "Gasto"}
                    amount={amount}
                    cycles={cycles}
                    stepByKey={stepByKey}
                    isForecast={({ cycle }) => FORECAST_STATUSES.includes(cycle.status)}
                />
            ))}
        </>
    );
}

interface AccountRowProps {
    name: string;
    kind: string;
    /** Saldo antes e depois, um por linha, quando a pessoa pede. */
    balance?: string[];
    amount: number;
    cycles: PlannerCycleRef[];
    stepByKey: ReadonlyMap<string, PlannerSimulationStep>;
    isForecast: (step: PlannerSimulationStep) => boolean;
}

function AccountRow({ name, kind, balance = [], amount, cycles, stepByKey, isForecast }: AccountRowProps) {
    const entries = cycles.flatMap((ref) => {
        const key = plannerCycleRefKey(ref);
        const step = stepByKey.get(key);
        return step ? [{ key, step, isForecast: isForecast(step) }] : [];
    });
    const forecast = entries.filter((entry) => entry.isForecast).length;

    return (
        <Collapsible className="border-b border-border px-3 py-2 last:border-b-0">
            <CollapsibleTrigger className={triggerClassName}>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium">{name}</span>
                    <span className="block text-[11px] text-muted-foreground">
                        {kind} • {forecastLabel(forecast, entries.length)}
                    </span>
                    {balance.map((line) => (
                        <span key={line} className="block text-[11px] text-muted-foreground tabular-nums">
                            {line}
                        </span>
                    ))}
                </span>
                <span className="font-mono text-xs tabular-nums">{formatMoney(amount)}</span>
                <ChevronDown aria-hidden className={chevronClassName} />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <ul className="mt-2 flex flex-col gap-1.5 border-l border-border pl-3">
                    {entries.map(({ key, step: { cycle, amount: moved }, isForecast: isEntryForecast }) => (
                        <li key={key} className="flex items-start justify-between gap-2 text-[11px]">
                            <span className="min-w-0">
                                <span className={cn("block truncate", isEntryForecast && "italic")} title={cycle.title}>
                                    {cycle.title}
                                </span>
                                <span className="text-muted-foreground">
                                    {isEntryForecast ? "Previsto" : "Lançado"}
                                    {cycle.dueDate && ` • ${formatCivilDate(cycle.dueDate)}`}
                                </span>
                            </span>
                            <span className="shrink-0 font-mono tabular-nums">{formatMoney(moved)}</span>
                        </li>
                    ))}
                </ul>
            </CollapsibleContent>
        </Collapsible>
    );
}
