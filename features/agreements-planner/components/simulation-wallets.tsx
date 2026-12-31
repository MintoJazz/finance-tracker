import { useId } from "react";
import { ItemActions, ItemContent, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { PlannerSimulation } from "@/features/agreements-planner/types";
import { formatCivilDate } from "@/lib/formatters";
import { FlushItem } from "./flush-item";
import { walletEntries, WALLETS_ROW_KEY } from "./simulation-groups";
import { entrySupport, SignedMoney, SimulationItem, SimulationRow, type SimulationLayout } from "./simulation-row";
import { walletsText } from "./simulation-wording";

interface BalancesSwitchProps {
    /** Vale para todos os saldos da simulação, inclusive os dos cartões e das pessoas. */
    showBalances: boolean;
    onShowBalancesChange: (showBalances: boolean) => void;
}

/** Interruptor dos saldos, opcionais porque só servem a quem os mantém em dia. */
export function BalancesSwitch({ showBalances, onShowBalancesChange }: BalancesSwitchProps) {
    const labelId = useId();

    // A `div` recebe a divisória da lista: o `FlushItem` zera a própria borda.
    return (
        <div>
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
        </div>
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

interface WalletsRowProps {
    simulation: PlannerSimulation;
    showBalances: boolean;
    layout: SimulationLayout;
}

/** A soma das carteiras em uma linha só: a carteira de cada pagamento não é conhecida antes dele. */
export function SimulationWalletsRow({ simulation, showBalances, layout }: WalletsRowProps) {
    return (
        <div>
            <SimulationRow rowKey={WALLETS_ROW_KEY} name="Todas as carteiras" text={walletsText(simulation.wallets, showBalances)} layout={layout}>
                {walletEntries(simulation).map((entry) => (
                    <SimulationItem
                        key={entry.key}
                        title={entry.step.cycle.title}
                        value={<SignedMoney value={entry.change} />}
                        support={entrySupport(entry)}
                    />
                ))}
            </SimulationRow>
            {showBalances && <NegativeWalletsWarning simulation={simulation} />}
        </div>
    );
}
