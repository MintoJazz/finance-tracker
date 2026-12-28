import { useId } from "react";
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
        <section aria-labelledby={labelId}>
            <div className="flex min-h-10 items-center justify-between gap-3">
                <h3 id={labelId} className="text-sm font-medium">
                    Comparar com as carteiras
                </h3>
                <Switch checked={isComparing} onCheckedChange={onCompareChange} aria-labelledby={labelId} />
            </div>
            {isComparing && (
                <div className="flex flex-col gap-1.5 pb-1 text-xs">
                    <dl className="flex flex-col gap-1">
                        <div className="flex justify-between gap-2">
                            <dt className="text-muted-foreground">Têm hoje</dt>
                            <dd className="font-mono tabular-nums">{formatMoney(walletsTotal)}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                            <dt className="text-muted-foreground">Ficariam com</dt>
                            <dd className={cn("font-mono tabular-nums", after < 0 && "text-destructive")}>
                                {formatMoney(after)}
                            </dd>
                        </div>
                    </dl>
                    {firstNegative && (
                        <p className="text-destructive">
                            O saldo fica negativo a partir de {firstNegative.title}
                            {firstNegative.dueDate && `, em ${formatCivilDate(firstNegative.dueDate)}`}.
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}
