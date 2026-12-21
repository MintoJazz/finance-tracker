import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { getInstallmentStatus } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { INSTALLMENT_PROGRESS_INDICATORS } from "@/domain/installments/ui/themes/installment";

export interface InstallmentProgressProps {
    item: Pick<
        InstallmentSummary,
        "paidInstallments" | "totalInstallments" | "isOverdue"
    >;
    className?: string;
}

/** Barra de progresso com o contador "pagas/total". */
export function InstallmentProgress({
    item,
    className,
}: InstallmentProgressProps) {
    const status = getInstallmentStatus(item);

    return (
        <div className={cn("flex items-center gap-2", className)}>
            <Progress
                value={item.paidInstallments}
                max={Math.max(1, item.totalInstallments)}
                className="w-20 sm:w-24"
                trackClassName="h-1.5"
                indicatorClassName={INSTALLMENT_PROGRESS_INDICATORS[status]}
                aria-label={`${item.paidInstallments} de ${item.totalInstallments} parcelas`}
            />
            <span className="text-xs tabular-nums text-muted-foreground">
                {item.paidInstallments}/{item.totalInstallments}
            </span>
        </div>
    );
}
