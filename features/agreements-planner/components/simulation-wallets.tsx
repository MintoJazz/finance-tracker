import { useId } from "react";
import { EntityDrawer } from "@/components/entity-drawer";
import { ItemActions, ItemContent, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { PlannerSimulation } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { FlushItem } from "./flush-item";
import { formatDifference } from "./simulation-total";
import { walletEntries } from "./simulation-groups";
import { entrySupport, SignedMoney, SimulationItem, SimulationRow } from "./simulation-row";

interface BalancesSwitchProps {
    /** Vale para todos os saldos da simulação, inclusive os do cartão e das cobranças, que aparecem na linha de cada um. */
    showBalances: boolean;
    onShowBalancesChange: (showBalances: boolean) => void;
}

/** Interruptor dos saldos, opcionais porque só servem a quem os mantém em dia. */
export function BalancesSwitch({ showBalances, onShowBalancesChange }: BalancesSwitchProps) {
    const labelId = useId();

    return (
        <FlushItem className="min-h-11">
            <ItemContent>
                <ItemTitle id={labelId} className="max-md:text-[12.5px]">
                    Mostrar saldos
                </ItemTitle>
            </ItemContent>
            <ItemActions>
                <Switch checked={showBalances} onCheckedChange={onShowBalancesChange} aria-labelledby={labelId} />
            </ItemActions>
        </FlushItem>
    );
}

/** O primeiro ciclo que deixa a soma das carteiras negativa. */
function NegativeWalletsWarning({ simulation: { wallets, steps } }: { simulation: PlannerSimulation }) {
    // Se a soma já começa negativa, nenhum ciclo é o que a deixou assim.
    const cycle = wallets.before < 0 ? undefined : steps.find(({ walletsAfter }) => walletsAfter < 0)?.cycle;
    if (!cycle) return null;

    return (
        <p className="border-t border-border px-(--row-px,0.75rem) py-2 text-xs text-destructive">
            O saldo fica negativo a partir de {cycle.title}
            {cycle.dueDate && `, em ${formatCivilDate(cycle.dueDate)}`}.
        </p>
    );
}

/** A soma das carteiras em uma linha só, na lateral do desktop, no formato das linhas de conta. */
export function SimulationWalletsRow({ simulation }: { simulation: PlannerSimulation }) {
    const { before, change, after } = simulation.wallets;

    return (
        <>
            <SimulationRow
                name="Carteiras"
                label={`Saldo hoje ${formatMoney(before)}`}
                value={<span className={cn(after < 0 && "text-destructive")}>{formatMoney(after)}</span>}
                valueSupport={formatDifference(change)}
                layout="sidebar"
            >
                {walletEntries(simulation).map((entry) => (
                    <SimulationItem
                        key={entry.key}
                        title={entry.step.cycle.title}
                        value={<SignedMoney value={entry.change} />}
                        support={entrySupport(entry)}
                    />
                ))}
            </SimulationRow>
            <NegativeWalletsWarning simulation={simulation} />
        </>
    );
}

/**
 * Interruptor dos saldos e a soma das carteiras, na gaveta do mobile:
 * a carteira de cada pagamento não é conhecida antes dele.
 */
export function SimulationWallets({
    simulation,
    showBalances,
    onShowBalancesChange,
}: BalancesSwitchProps & { simulation: PlannerSimulation }) {
    const { wallets } = simulation;

    return (
        <>
            <BalancesSwitch showBalances={showBalances} onShowBalancesChange={onShowBalancesChange} />
            {showBalances && (
                <>
                    <dl className="border-t border-border">
                        <EntityDrawer.Detail label="Carteiras hoje">
                            <span className="font-mono tabular-nums">{formatMoney(wallets.before)}</span>
                        </EntityDrawer.Detail>
                        <EntityDrawer.Detail label="Carteiras depois">
                            <span className={cn("font-mono tabular-nums", wallets.after < 0 && "text-destructive")}>
                                {formatMoney(wallets.after)}
                            </span>
                        </EntityDrawer.Detail>
                    </dl>
                    <NegativeWalletsWarning simulation={simulation} />
                </>
            )}
        </>
    );
}
