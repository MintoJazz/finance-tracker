import { toPercent } from "@/components/entity-drawer";
import { CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import type { PlannerTotals } from "@/features/agreements-planner/types";
import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface TotalProps {
    label: string;
    /** O que falta. */
    amount: number;
    settled: number;
    settledLabel: string;
    indicatorClassName: string;
    /** Duas colunas estreitas: valor menor e sem o total do período. */
    compact?: boolean;
}

function Total({ label, amount, settled, settledLabel, indicatorClassName, compact }: TotalProps) {
    const total = settled + amount;

    return (
        <div className={cn("flex min-w-0 flex-col gap-1.5", !compact && "gap-2")}>
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className={cn("truncate font-mono font-semibold tabular-nums", compact ? "text-base" : "text-xl")}>
                {formatMoney(amount)}
            </span>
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

/** Falta pagar e falta receber do período inteiro; busca e filtros não os mudam. No painel, um bloco para cada. */
export function Totals({ totals, compact }: { totals: PlannerTotals; compact?: boolean }) {
    const hasNotes = totals.unrecorded.count > 0 || totals.projectedCount > 0;
    const toPay = (
        <Total
            label="Falta pagar"
            amount={totals.toPay}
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
            settled={totals.received}
            settledLabel="já recebidos"
            indicatorClassName="bg-emerald-500"
            compact={compact}
        />
    );

    if (compact) {
        return (
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-5">
                    {toPay}
                    {toReceive}
                </div>
                <TotalsNotes totals={totals} />
            </div>
        );
    }

    return (
        <>
            <CardContent>{toPay}</CardContent>
            <Separator />
            <CardContent>{toReceive}</CardContent>
            <Separator />
            {hasNotes && (
                <>
                    <CardContent>
                        <TotalsNotes totals={totals} />
                    </CardContent>
                    <Separator />
                </>
            )}
        </>
    );
}
