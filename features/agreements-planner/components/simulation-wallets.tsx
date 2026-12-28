import { useId } from "react";
import { EntityDrawer } from "@/components/entity-drawer";
import { Switch } from "@/components/ui/switch";
import type { PlannerSimulation } from "@/features/agreements-planner/types";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
    simulation: PlannerSimulation;
    isComparing: boolean;
    onCompareChange: (isComparing: boolean) => void;
}

/** Comparação opcional com a soma das carteiras: a carteira de cada pagamento não é conhecida antes dele. */
export function SimulationWallets({ simulation, isComparing, onCompareChange }: Props) {
    const labelId = useId();
    const { walletsTotal, toPay, toReceive, steps } = simulation;
    const after = walletsTotal + toReceive - toPay;
    const firstNegative = steps.find(({ walletsAfter }) => walletsAfter < 0)?.cycle;

    return (
        <EntityDrawer.Section label="Carteiras">
            <div className="flex min-h-11 items-center justify-between gap-3 px-3">
                <span id={labelId} className="text-[12.5px] font-medium">
                    Comparar com as carteiras
                </span>
                <Switch checked={isComparing} onCheckedChange={onCompareChange} aria-labelledby={labelId} />
            </div>
            {isComparing && (
                <dl className="border-t border-border">
                    <EntityDrawer.Detail label="Têm hoje">
                        <span className="font-mono tabular-nums">{formatMoney(walletsTotal)}</span>
                    </EntityDrawer.Detail>
                    <EntityDrawer.Detail label="Ficariam com">
                        <span className={cn("font-mono tabular-nums", after < 0 && "text-destructive")}>
                            {formatMoney(after)}
                        </span>
                    </EntityDrawer.Detail>
                </dl>
            )}
            {isComparing && firstNegative && (
                <p className="border-t border-border px-3 py-2 text-xs text-destructive">
                    O saldo fica negativo a partir de {firstNegative.title}
                    {firstNegative.dueDate && `, em ${formatCivilDate(firstNegative.dueDate)}`}.
                </p>
            )}
        </EntityDrawer.Section>
    );
}
