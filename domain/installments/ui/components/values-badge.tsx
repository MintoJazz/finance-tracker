import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/formatters";

interface Props {
    totalInstallments: number;
    installmentAmount: number;
    totalAmount: number;
}

/** O resumo no topo das etapas de parcelas e de valor, ex.: "12x · R$ 100,00 · Total R$ 1.200,00". */
export function ValuesBadge({ totalInstallments, installmentAmount, totalAmount }: Props) {
    return (
        <div className="flex justify-center pt-1">
            <Badge
                variant="outline"
                className="gap-1.5 px-2.5 py-1.5 bg-accent text-[11px] leading-none font-normal tabular-nums text-muted-foreground border-0 inline-flex items-center"
            >
                <span className="font-medium text-foreground">{totalInstallments}x</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-foreground">{formatMoney(installmentAmount)}</span>
                <span aria-hidden="true">·</span>
                <span>Total</span>
                <strong className="font-medium text-foreground">{formatMoney(totalAmount)}</strong>
            </Badge>
        </div>
    );
}
