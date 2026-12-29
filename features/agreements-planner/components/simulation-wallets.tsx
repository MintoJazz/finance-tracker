import { useId } from "react";
import { EntityDrawer } from "@/components/entity-drawer";
import { Switch } from "@/components/ui/switch";
import type { PlannerSimulation } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
    simulation: PlannerSimulation;
    /** Vale para todos os saldos da simulação, inclusive os do cartão e das cobranças, que aparecem na linha de cada um. */
    showBalances: boolean;
    onShowBalancesChange: (showBalances: boolean) => void;
}

/**
 * Interruptor dos saldos, opcionais porque só servem a quem os mantém em dia, e a soma das carteiras:
 * a carteira de cada pagamento não é conhecida antes dele.
 */
export function SimulationWallets({ simulation, showBalances, onShowBalancesChange }: Props) {
    const labelId = useId();
    const { wallets, steps } = simulation;
    // Se a soma já começa negativa, nenhum ciclo é o que a deixou assim.
    const firstNegative =
        wallets.before < 0 ? undefined : steps.find(({ walletsAfter }) => walletsAfter < 0)?.cycle;

    return (
        <>
            <div className="flex min-h-11 items-center justify-between gap-3 px-3">
                <span id={labelId} className="text-[12.5px] font-medium">
                    Mostrar saldos
                </span>
                <Switch checked={showBalances} onCheckedChange={onShowBalancesChange} aria-labelledby={labelId} />
            </div>
            {showBalances && (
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
            )}
            {showBalances && firstNegative && (
                <p className="border-t border-border px-3 py-2 text-xs text-destructive">
                    O saldo fica negativo a partir de {firstNegative.title}
                    {firstNegative.dueDate && `, em ${formatCivilDate(firstNegative.dueDate)}`}.
                </p>
            )}
        </>
    );
}
