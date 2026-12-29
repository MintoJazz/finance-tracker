import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";
import { claimModeLabel, claimPartyLabel } from "@/features/agreements-planner/components/claim-labels";
import {
    plannerCycleRefKey,
    toPlannerCycleRef,
    type PlannerCycleRef,
} from "@/features/agreements-planner/schemas/planner-simulation.schema";
import type {
    PlannerSimulation,
    PlannerSimulationAccountBalance,
    PlannerSimulationCategory,
    PlannerSimulationStep,
} from "@/features/agreements-planner/types";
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

function balanceKind({ type, party }: PlannerSimulationAccountBalance): string {
    if (type === "CREDIT") return "Cartão, a dívida diminui";
    return type === "PAYABLE" ? `Dívida com ${party?.name}, diminui` : `A receber de ${party?.name}, diminui`;
}

const balanceLines = ({ type, before, after }: PlannerSimulationAccountBalance) =>
    type === "RECEIVABLE"
        ? [`A receber hoje ${formatMoney(before)}`, `Depois ${formatMoney(after)}`]
        : [`Dívida hoje ${formatDebt(before)}`, `Depois ${formatDebt(after)}`];

const EFFECT_LABELS: Record<PlannerSimulationCategory["effect"], string> = {
    EXPENSE: "Gasto",
    INCOME: "Receita",
    RELIEF: "Reembolso, alivia o gasto",
};

/** Avisos da categoria: o gasto que espera confirmação e, no alívio, quanto sobra com os gastos escolhidos nela. */
function categoryLines(category: PlannerSimulationCategory, categories: PlannerSimulationCategory[]): string[] {
    if (category.timing === "ON_RECEIPT") return ["Só entra quando o recebimento for confirmado"];

    const now = categories.filter(({ target, timing }) => target?.id === category.target?.id && timing === "NOW");
    if (category.effect !== "RELIEF" || now.length === 1) return [];

    const result = now.reduce((total, { effect, amount }) => total + (effect === "EXPENSE" ? -amount : amount), 0);
    return [`Resultado na categoria: ${formatMoney(result)}`];
}

interface Props extends Pick<PlannerSimulation, "balances" | "categories" | "steps"> {
    /** Mostra cada conta antes e depois. */
    showBalances: boolean;
}

/** Quanto os escolhidos mudam em cada conta ou categoria, com o que já foi lançado e o que é previsto. */
export function SimulationAccounts({ balances, categories, steps, showBalances }: Props) {
    const stepByKey = new Map(
        steps.flatMap((step) => {
            const ref = toPlannerCycleRef(step.cycle);
            return ref ? [[plannerCycleRefKey(ref), step] as const] : [];
        }),
    );

    return (
        <>
            {balances.map((balance) => (
                <AccountRow
                    key={`${balance.type}:${balance.target.id}`}
                    name={balance.target.name}
                    kind={balanceKind(balance)}
                    lines={showBalances ? balanceLines(balance) : []}
                    // O tipo já diz que diminui.
                    amount={Math.abs(balance.change)}
                    cycles={balance.cycles}
                    showMode
                    stepByKey={stepByKey}
                    // O que se move é o pagamento ou o recebimento, que ainda não existe.
                    isForecast={() => true}
                />
            ))}
            {categories.map((category) => (
                <AccountRow
                    key={`category:${category.target?.id}:${category.effect}:${category.timing}`}
                    name={category.target?.name ?? "Sem categoria"}
                    kind={EFFECT_LABELS[category.effect]}
                    lines={categoryLines(category, categories)}
                    amount={category.amount}
                    cycles={category.cycles}
                    stepByKey={stepByKey}
                    // Na cobrança, a categoria só muda com o recebimento.
                    isForecast={({ cycle }) => cycle.claim !== null || FORECAST_STATUSES.includes(cycle.status)}
                />
            ))}
        </>
    );
}

interface AccountRowProps {
    name: string;
    kind: string;
    /** Apoio abaixo do tipo: saldo antes e depois ou aviso, um por linha. */
    lines: string[];
    amount: number;
    cycles: PlannerCycleRef[];
    stepByKey: ReadonlyMap<string, PlannerSimulationStep>;
    isForecast: (step: PlannerSimulationStep) => boolean;
    /** Explica, em cada ciclo de cobrança, quando o recebimento é registrado. */
    showMode?: boolean;
}

function AccountRow({ name, kind, lines, amount, cycles, stepByKey, isForecast, showMode }: AccountRowProps) {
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
                    {lines.map((line) => (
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
                                    {cycle.claim && ` • ${claimPartyLabel(cycle.claim, cycle.direction)}`}
                                </span>
                                {showMode && cycle.claim && (
                                    <span className="block text-muted-foreground">
                                        {claimModeLabel(cycle.claim, cycle.direction)}
                                    </span>
                                )}
                            </span>
                            <span className="shrink-0 font-mono tabular-nums">{formatMoney(moved)}</span>
                        </li>
                    ))}
                </ul>
            </CollapsibleContent>
        </Collapsible>
    );
}
