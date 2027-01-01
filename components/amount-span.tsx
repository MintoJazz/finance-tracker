import { formatOptionalMoney } from "@/lib/formatters";
import { cn } from "cn";

interface Props {
    /** `null`: ainda sem valor definido; aparece em texto, sem a cor da direção. */
    amount: number | null
    isCancelled?: boolean
    isPositive?: boolean
    isNegative?: boolean
    className?: string
}

export function AmountSpan({ className, amount, isCancelled, isPositive, isNegative }: Props) {
    return <div className={cn(
        "tabular-nums font-medium",
        amount === null ? "text-muted-foreground" : "font-mono",
        isCancelled && "text-muted-foreground",
        amount !== null && isPositive && "text-emerald-500/90",
        amount !== null && isNegative && "text-rose-500/90",
        className
    )}> 
        {formatOptionalMoney(amount)}
    </div>
}