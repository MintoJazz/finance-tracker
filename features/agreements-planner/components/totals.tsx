import { toPercent } from "@/components/entity-drawer";
import { Progress } from "@/components/ui/progress";
import type { PlannerTotals } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface TotalProps {
    label: string;
    /** O que falta. */
    amount: number;
    /** Contas ainda sem valor, que o número não inclui. */
    undefinedCount: number;
    settled: number;
    settledLabel: string;
    indicatorClassName: string;
    /** Duas colunas estreitas: valor menor e sem o total do período. */
    compact?: boolean;
}

function Total({ label, amount, undefinedCount, settled, settledLabel, indicatorClassName, compact }: TotalProps) {
    const total = settled + amount;

    return (
        <div className={cn("flex min-w-0 flex-col gap-1.5", !compact && "gap-2")}>
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className={cn("truncate font-mono font-semibold tabular-nums", compact ? "text-base" : "text-xl")}>
                {formatMoney(amount)}
            </span>
            {undefinedCount > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">
                    + {undefinedCount} {undefinedCount === 1 ? "conta" : "contas"} sem valor
                </span>
            )}
            <Progress
                value={toPercent(settled, total)}
                aria-label={settledLabel}
                trackClassName="h-1"
                indicatorClassName={indicatorClassName}
            />
            <span className="text-[11px] text-muted-foreground tabular-nums">
                {compact ? formatMoney(settled) : `${formatMoney(settled)} de ${formatMoney(total)}`} {settledLabel}
            </span>
        </div>
    );
}

/** O que os totais deixam de fora e o que incluem sem ser certo. */
function TotalsNotes({ totals: { unrecorded, projectedCount } }: { totals: PlannerTotals }) {
    if (unrecorded.count === 0 && projectedCount === 0) return null;

    const expected = [
        unrecorded.toPay > 0 && `${formatMoney(unrecorded.toPay)} a pagar`,
        unrecorded.toReceive > 0 && `${formatMoney(unrecorded.toReceive)} a receber`,
    ].filter(Boolean);

    return (
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            {unrecorded.count > 0 && (
                <p>
                    Fora dos totais: {unrecorded.count}{" "}
                    {unrecorded.count === 1 ? "ciclo vencido sem registro" : "ciclos vencidos sem registro"}
                    {expected.length > 0 && ` (${expected.join(" e ")})`}.
                </p>
            )}
            {projectedCount > 0 && (
                <p>
                    Inclui {projectedCount} {projectedCount === 1 ? "ciclo ainda projetado" : "ciclos ainda projetados"}.
                </p>
            )}
        </div>
    );
}

/** Falta pagar e falta receber do período inteiro; busca e filtros não os mudam. */
export function Totals({ totals, compact }: { totals: PlannerTotals; compact?: boolean }) {
    const toPay = (
        <Total
            label="Falta pagar"
            amount={totals.toPay}
            undefinedCount={totals.undefinedAmount.toPay}
            settled={totals.paid}
            settledLabel="já pagos"
            indicatorClassName="bg-rose-500"
            compact={compact}
        />
    );
    const toReceive = (
        <Total
            label="Falta receber"
            amount={totals.toReceive}
            undefinedCount={totals.undefinedAmount.toReceive}
            settled={totals.received}
            settledLabel="já recebidos"
            indicatorClassName="bg-emerald-500"
            compact={compact}
        />
    );

    return (
        <div className="flex flex-col gap-4">
            <div className={cn("grid grid-cols-2", compact ? "gap-5" : "gap-8")}>
                {toPay}
                {toReceive}
            </div>
            <TotalsNotes totals={totals} />
        </div>
    );
}
