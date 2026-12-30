import { formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
    toPay: number;
    toReceive: number;
    /** Texto curto à direita de "Diferença". */
    note?: string;
    className?: string;
}

/** "+R$ 10,00" quando entra mais do que sai. */
export const formatDifference = (value: number) => `${value > 0 ? "+" : ""}${formatMoney(value)}`;

/** Diferença entre o que entra e o que sai, com os dois lados. */
export function SimulationTotal({ toPay, toReceive, note, className }: Props) {
    const isEmpty = toPay === 0 && toReceive === 0;

    return (
        <div className={cn("flex flex-col gap-3", className)}>
            <div>
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <p>Diferença</p>
                    {note && <p>{note}</p>}
                </div>
                <p aria-live="polite" className="truncate font-mono text-xl font-semibold tabular-nums">
                    {formatDifference(toReceive - toPay)}
                </p>
            </div>

            {!isEmpty && (
                <div aria-hidden className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
                    {toReceive > 0 && <span className="bg-emerald-500" style={{ flexGrow: toReceive }} />}
                    {toPay > 0 && <span className="bg-rose-500" style={{ flexGrow: toPay }} />}
                </div>
            )}

            <dl className="flex flex-col gap-1 text-xs">
                <Side label="A receber" amount={toReceive} dotClassName="bg-emerald-500" />
                <Side label="A pagar" amount={toPay} dotClassName="bg-rose-500" />
            </dl>
        </div>
    );
}

function Side({ label, amount, dotClassName }: { label: string; amount: number; dotClassName: string }) {
    return (
        <div className="flex items-center gap-2">
            <span aria-hidden className={cn("size-2 rounded-full", dotClassName)} />
            <dt className="flex-1 text-muted-foreground">{label}</dt>
            <dd className="font-mono tabular-nums">{formatMoney(amount)}</dd>
        </div>
    );
}
